import { GoogleGenerativeAI } from 'https://esm.sh/@google/generative-ai';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';

// Definir os cabeçalhos CORS para permitir requisições do seu frontend
const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // Substitua por seu domínio de frontend em produção
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Interface para os parâmetros de entrada da geração de copy
interface GenerationParams {
  product: string;
  benefits: string;
  objection: string;
  target_audience: string;
}

// Interface para o corpo da requisição completa
interface RequestBody extends GenerationParams {
  copy_type: string;
}

// Definir as variáveis de ambiente que o Worker espera
interface Env {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SUPABASE_ANON_KEY: string;
  GEMINI_API_KEY: string;
}

// Função auxiliar para gerar a copy e salvar no Supabase
async function generateAndSaveCopy(
  type: string, // Este é o copy_type
  params: GenerationParams, // Estes são os outros parâmetros
  userId: string,
  env: Env // O objeto 'env' contém as variáveis de ambiente do Worker
): Promise<string> {
  console.log("Worker: Inside generateAndSaveCopy. Environment variables received:", env); // Log para depuração
  const { product, benefits, objection, target_audience } = params;

  // Inicializar Google Gemini client com a chave do ambiente do Worker
  const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  // Inicializar Supabase client com as chaves do ambiente do Worker
  // Usar a chave de serviço para operações de backend que precisam de RLS bypass
  const supabase = createClient(
    env.SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY
  );

  // --- Lógica de verificação de limite de cópias ---
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('plan')
    .eq('id', userId)
    .single();

  if (profileError || !profile) {
    console.error("Worker: Erro ao buscar plano do usuário:", profileError?.message || "Perfil não encontrado.");
    throw new Error("Falha ao verificar o plano do usuário.");
  }

  const userPlan = profile.plan;
  let copyLimit: number | 'unlimited';

  switch (userPlan) {
    case 'free':
      copyLimit = 3;
      break;
    case 'start':
      copyLimit = 60;
      break;
    case 'performance':
      copyLimit = 'unlimited';
      break;
    default:
      copyLimit = 0; // Plano desconhecido, tratar como 0 ou erro
  }

  if (copyLimit !== 'unlimited') {
    const { count, error: copiesCountError } = await supabase
      .from('generated_copies')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (copiesCountError) {
      console.error("Worker: Erro ao contar cópias geradas:", copiesCountError);
      throw new Error("Falha ao verificar o número de cópias geradas.");
    }

    if ((count || 0) >= copyLimit) {
      throw new Error("Limite de cópias atingido para o seu plano. Por favor, faça um upgrade.");
    }
  }
  // --- Fim da lógica de verificação de limite ---

  let prompt = "";
  switch (type) {
    case "headline":
      prompt = `Gere 5 headlines persuasivas para um produto/serviço.
      Produto/Serviço: ${product}
      Benefícios: ${benefits}
      Objeção comum: ${objection}
      Público-alvo: ${target_audience}
      Formato: Liste as headlines numeradas.`;
      break;
    case "vsl":
      prompt = `Crie um roteiro de VSL (Video Sales Letter) detalhado para o seguinte produto/serviço, usando a estrutura AIDA (Atenção, Interesse, Desejo, Ação).
      Produto/Serviço: ${product}
      Benefícios: ${benefits}
      Objeção comum: ${objection}
      Público-alvo: ${target_audience}
      Inclua seções para cada etapa da AIDA, com exemplos de frases e chamadas para ação.`;
      break;
    case "ad":
      prompt = `Escreva 3 opções de copy para anúncios (Facebook/Instagram/Google Ads) para o seguinte produto/serviço.
      Produto/Serviço: ${product}
      Benefícios: ${benefits}
      Objeção comum: ${objection}
      Público-alvo: ${target_audience}
      Cada opção deve incluir: Título, Descrição, Call to Action.`;
      break;
    case "email":
      prompt = `Crie um e-mail de alta conversão para o seguinte produto/serviço, utilizando a lógica PAS (Problema, Agitação, Solução).
      Produto/Serviço: ${product}
      Benefícios: ${benefits}
      Objeção comum: ${objection}
      Público-alvo: ${target_audience}
      O e-mail deve ter um assunto chamativo, corpo persuasivo e uma clara chamada para ação.`;
      break;
    case "whatsapp":
      prompt = `Desenvolva 3 mensagens de copy para vendas via WhatsApp para o seguinte produto/serviço, incorporando gatilhos mentais.
      Produto/Serviço: ${product}
      Benefícios: ${benefits}
      Objeção comum: ${objection}
      Público-alvo: ${target_audience}
      Cada mensagem deve ser concisa e direta, com uma chamada para ação.`;
      break;
    default:
      throw new Error("Tipo de copy inválido.");
  }

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const generatedText = response.text();

    // Store in Supabase
    const { error } = await supabase
      .from('generated_copies')
      .insert({
        user_id: userId,
        type: type,
        input_params: params,
        generated_text: generatedText,
      });

    if (error) {
      console.error("Erro ao salvar a copy gerada no Supabase:", error);
      throw new Error("Falha ao salvar o histórico da copy.");
    }

    return generatedText;
  } catch (error: any) {
    console.error("Erro durante a geração ou salvamento da copy:", error.message || error);
    throw new Error("Falha ao gerar copy: " + (error.message || "Erro desconhecido"));
  }
}

// Ponto de entrada principal para a função Edge do Supabase
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // Lidar com requisições OPTIONS (preflight CORS)
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Logs mais detalhados para depuração
    console.log("Worker: Request received.");
    console.log("Worker: Full env object:", JSON.stringify(env));
    console.log("Worker: SUPABASE_URL from env:", env.SUPABASE_URL);
    console.log("Worker: SUPABASE_ANON_KEY from env:", env.SUPABASE_ANON_KEY);
    console.log("Worker: SUPABASE_SERVICE_ROLE_KEY from env:", env.SUPABASE_SERVICE_ROLE_KEY);
    console.log("Worker: GEMINI_API_KEY from env:", env.GEMINI_API_KEY);


    try {
      // Autenticação JWT: Verificar o token do Supabase
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        console.error("Worker: Authorization header missing or malformed.");
        return new Response(JSON.stringify({ error: "Não autorizado: Nenhum token fornecido ou formato inválido." }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const token = authHeader.split(' ')[1];
      // Usar SUPABASE_ANON_KEY para inicializar o cliente para validação de token
      const supabaseAuth = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY); 
      const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);

      if (authError || !user) {
        console.error("Worker: Erro de autenticação JWT no Worker:", authError?.message || "Usuário não encontrado.");
        return new Response(JSON.stringify({ error: "Proibido: Token inválido ou expirado." }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const userId = user.id;

      // Ler o corpo da requisição
      const requestBody: RequestBody = await request.json();
      const { copy_type, ...generationParams } = requestBody;

      if (!copy_type) {
        return new Response(JSON.stringify({ error: "Tipo de copy não fornecido no corpo da requisição." }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const generatedText = await generateAndSaveCopy(copy_type, generationParams, userId, env);

      return new Response(JSON.stringify({ generatedText }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });

    } catch (error: any) {
      console.error("Erro no Worker:", error);
      return new Response(JSON.stringify({ error: error.message || "Erro interno do servidor." }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  },
};
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

dotenv.config(); // Garante que as variáveis de ambiente sejam carregadas no início

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Initialize Google Gemini client
const geminiApiKey = process.env.GEMINI_API_KEY;
if (!geminiApiKey) {
  console.error("ERRO: GEMINI_API_KEY não está configurada no backend/.env");
  // Em um ambiente de produção, você pode querer sair do processo aqui
}
const genAI = new GoogleGenerativeAI(geminiApiKey!);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// Initialize Supabase client for backend (using service role key for RLS bypass)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error("ERRO: SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não estão configuradas no backend/.env");
}
const supabase = createClient(
  supabaseUrl!,
  supabaseServiceRoleKey!
);

// Middleware for JWT authentication (using Supabase JWT)
const authenticateJWT = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  console.log("Backend: Iniciando autenticação JWT...");

  if (authHeader) {
    const token = authHeader.split(' ')[1]; // Bearer TOKEN
    console.log("Backend: Token recebido (primeiros 10 caracteres):", token ? token.substring(0, 10) + "..." : "Nenhum token");

    try {
      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data.user) {
        console.error("Backend: Erro de autenticação JWT:", error?.message || "Usuário não encontrado para o token:", token ? token.substring(0, 10) + "..." : "Nenhum token");
        return res.status(403).json({ error: "Proibido: Token inválido ou expirado." });
      }

      (req as any).user = data.user; // Anexa o usuário ao objeto de requisição
      console.log("Backend: Usuário autenticado com sucesso:", data.user.id);
      next();
    } catch (err) {
      console.error("Backend: Erro ao verificar JWT:", err);
      return res.status(403).json({ error: "Proibido: Falha na verificação do token." });
    }
  } else {
    console.error("Backend: Nenhum cabeçalho de autorização fornecido.");
    res.status(401).json({ error: "Não autorizado: Nenhum token fornecido." });
  }
};

// Helper function to generate copy
const generateCopy = async (type: string, params: { product: string; benefits: string; objection: string; target_audience: string }, userId: string) => {
  const { product, benefits, objection, target_audience } = params;
  console.log(`Backend: Gerando copy do tipo '${type}' para o usuário '${userId}' com os parâmetros:`, params);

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
      console.error("Backend: Tipo de copy inválido:", type);
      throw new Error("Tipo de copy inválido.");
  }

  try {
    console.log("Backend: Enviando prompt para a API Gemini...");
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const generatedText = response.text();
    console.log("Backend: Resposta recebida da API Gemini. Tamanho do texto gerado:", generatedText.length);

    // Store in Supabase
    console.log("Backend: Tentando salvar a copy gerada no Supabase...");
    const { error } = await supabase
      .from('generated_copies')
      .insert({
        user_id: userId,
        type: type,
        input_params: params,
        generated_text: generatedText,
      });

    if (error) {
      console.error("Backend: Erro ao salvar a copy gerada no Supabase:", error);
      throw new Error("Falha ao salvar o histórico da copy.");
    }
    console.log("Backend: Copy gerada salva no Supabase com sucesso.");

    return generatedText;
  } catch (error: any) {
    console.error("Backend: Erro durante a geração ou salvamento da copy:", error.message || error);
    throw new Error("Falha ao gerar copy: " + (error.message || "Erro desconhecido"));
  }
};

// API Endpoints
app.post('/generate/headline', authenticateJWT, async (req, res) => {
  try {
    console.log("Backend: Requisição recebida para /generate/headline");
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("headline", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    console.error("Backend: Erro no endpoint /generate/headline:", error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/vsl', authenticateJWT, async (req, res) => {
  try {
    console.log("Backend: Requisição recebida para /generate/vsl");
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("vsl", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    console.error("Backend: Erro no endpoint /generate/vsl:", error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/ad', authenticateJWT, async (req, res) => {
  try {
    console.log("Backend: Requisição recebida para /generate/ad");
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("ad", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    console.error("Backend: Erro no endpoint /generate/ad:", error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/email', authenticateJWT, async (req, res) => {
  try {
    console.log("Backend: Requisição recebida para /generate/email");
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("email", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    console.error("Backend: Erro no endpoint /generate/email:", error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/whatsapp', authenticateJWT, async (req, res) => {
  try {
    console.log("Backend: Requisição recebida para /generate/whatsapp");
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("whatsapp", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    console.error("Backend: Erro no endpoint /generate/whatsapp:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// Novo endpoint de teste
app.get('/test', (req, res) => {
  console.log("Backend: Requisição recebida para /test");
  res.status(200).json({ message: "Backend está funcionando!" });
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
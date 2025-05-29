import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai'; // Importar Gemini
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Initialize Google Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!); // Usar a chave do Gemini
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Usar o modelo Gemini 1.5 Flash

// Initialize Supabase client for backend (using service role key for RLS bypass)
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Middleware for JWT authentication (using Supabase JWT)
const authenticateJWT = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1]; // Bearer TOKEN

    try {
      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data.user) {
        console.error("JWT authentication error:", error?.message || "User not found");
        return res.sendStatus(403); // Forbidden
      }

      (req as any).user = data.user; // Attach user to request object
      next();
    } catch (err) {
      console.error("Error verifying JWT:", err);
      return res.sendStatus(403);
    }
  } else {
    res.sendStatus(401); // Unauthorized
  }
};

// Helper function to generate copy
const generateCopy = async (type: string, params: { product: string; benefits: string; objection: string; target_audience: string }, userId: string) => {
  const { product, benefits, objection, target_audience } = params;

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
    const result = await model.generateContent(prompt); // Usar Gemini para gerar conteúdo
    const response = await result.response;
    const generatedText = response.text(); // Obter o texto da resposta do Gemini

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
      console.error("Error saving generated copy to Supabase:", error);
      throw new Error("Failed to save copy history.");
    }

    return generatedText;
  } catch (error) {
    console.error("Error generating copy with Gemini:", error);
    throw new Error("Failed to generate copy.");
  }
};

// API Endpoints
app.post('/generate/headline', authenticateJWT, async (req, res) => {
  try {
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("headline", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/vsl', authenticateJWT, async (req, res) => {
  try {
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("vsl", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/ad', authenticateJWT, async (req, res) => {
  try {
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("ad", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/email', authenticateJWT, async (req, res) => {
  try {
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("email", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/generate/whatsapp', authenticateJWT, async (req, res) => {
  try {
    const { product, benefits, objection, target_audience } = req.body;
    const userId = (req as any).user.id;
    const generatedText = await generateCopy("whatsapp", { product, benefits, objection, target_audience }, userId);
    res.json({ generatedText });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
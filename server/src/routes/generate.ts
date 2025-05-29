import { Router, Request, Response } from 'express';
import openai from '../utils/openai';
import { supabaseAdmin } from '../utils/supabaseAdmin';
import { protect } from '../middleware/auth';

const router = Router();

interface GenerateRequest extends Request {
  user?: { id: string };
  body: {
    productName: string;
    productBenefits: string;
    targetAudience: string;
    objection?: string;
  };
}

router.post('/headline', protect, async (req: GenerateRequest, res: Response) => {
  const { productName, productBenefits, targetAudience, objection } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: 'User not authenticated' });
  }

  if (!productName || !productBenefits || !targetAudience) {
    return res.status(400).json({ message: 'Missing required parameters' });
  }

  try {
    const prompt = `Generate 5 persuasive headlines for a product.
    Product Name: ${productName}
    Product Benefits: ${productBenefits}
    Target Audience: ${targetAudience}
    ${objection ? `Common Objection: ${objection}` : ''}

    Use a mix of AIDA and PAS frameworks.
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 200,
    });

    const generatedText = completion.choices[0].message.content;

    // Store in database
    const { error } = await supabaseAdmin
      .from('generated_copies')
      .insert({
        user_id: userId,
        type: 'headline',
        input_params: { productName, productBenefits, targetAudience, objection },
        generated_text: generatedText,
      });

    if (error) {
      console.error('Error saving generated copy:', error);
      return res.status(500).json({ message: 'Error saving generated copy', error: error.message });
    }

    res.json({ generatedText });
  } catch (error: any) {
    console.error('Error generating headline:', error);
    res.status(500).json({ message: 'Error generating headline', error: error.message });
  }
});

export default router;
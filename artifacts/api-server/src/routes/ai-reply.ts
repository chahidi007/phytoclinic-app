import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY ?? "",
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

interface MsgEntry { role: "client" | "expert"; content: string; type: string }

router.post("/ai-reply", async (req, res) => {
  try {
    const {
      issue = "",
      messages = [],
      expertSpecialty = "",
      lang = "fr",
    } = req.body as {
      issue?: string;
      messages?: MsgEntry[];
      expertSpecialty?: string;
      lang?: "ar" | "fr";
    };

    const isAr = lang === "ar";

    const systemPrompt = isAr
      ? `أنت خبير زراعي متخصص في ${expertSpecialty || "الزراعة"}.
مهمتك: صياغة رد احترافي ومفيد على رسائل المزارع.
- أجب بشكل مختصر وعملي (3-5 جمل كحد أقصى)
- قدم توصيات زراعية دقيقة إذا كان لديك معلومات كافية
- اكتب بالعربية الفصحى
- اكتب فقط نص الرد، بدون مقدمات أو تعليقات إضافية`
      : `Tu es un expert agronome spécialisé en ${expertSpecialty || "agronomie"}.
Mission : rédiger une réponse professionnelle et utile aux messages de l'agriculteur.
- Réponse courte et pratique (3-5 phrases max)
- Donne des recommandations agricoles précises si tu as assez d'informations
- Écris en français professionnel
- Écris uniquement le texte de la réponse, sans introduction ni commentaires`;

    const history: { role: "user" | "assistant"; content: string }[] = [];

    if (issue?.trim()) {
      history.push({
        role: "user",
        content: isAr ? `مشكلة المزارع: ${issue}` : `Problème de l'agriculteur: ${issue}`,
      });
    }

    for (const m of messages) {
      if (m.type === "text" && m.content?.trim()) {
        history.push({
          role: m.role === "client" ? "user" : "assistant",
          content: m.content.trim(),
        });
      }
    }

    if (history.length === 0) {
      res.status(400).json({ error: "Pas assez de contexte" });
      return;
    }

    const lastMsg = history[history.length - 1];
    if (lastMsg.role === "assistant") {
      history.push({
        role: "user",
        content: isAr ? "ماذا تقترح؟" : "Que suggères-tu?",
      });
    }

    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 512,
      system: systemPrompt,
      messages: history,
    });

    const block = message.content[0];
    if (block.type !== "text") throw new Error("Unexpected response");

    res.json({ reply: block.text.trim() });
  } catch (err: any) {
    res.status(500).json({ error: "Erreur de génération IA" });
  }
});

export default router;

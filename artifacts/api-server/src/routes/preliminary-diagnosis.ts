import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY ?? "",
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

router.post("/preliminary-diagnosis", async (req, res) => {
  try {
    const { description = "", culture = "", region = "", lang = "fr" } = req.body as {
      description?: string;
      culture?: string;
      region?: string;
      lang?: "ar" | "fr";
    };

    if (!description.trim()) {
      res.status(400).json({ error: "Description manquante" });
      return;
    }

    const isAr = lang === "ar";

    const systemPrompt = isAr
      ? `أنت خبير زراعي متخصص في أمراض النباتات. حلل وصف المشكلة الزراعية وقدم تشخيصاً أولياً دقيقاً.
أجب دائماً بتنسيق JSON صحيح فقط، بدون أي نص إضافي.`
      : `Tu es un expert agronome spécialisé en phytopathologie. Analyse la description du problème agricole et fournis un diagnostic préliminaire précis.
Réponds toujours en JSON valide uniquement, sans aucun texte supplémentaire.`;

    const userPrompt = isAr
      ? `وصف المشكلة: ${description}
${culture ? `المحصول: ${culture}` : ""}
${region ? `المنطقة: ${region}` : ""}

قدم تشخيصاً بتنسيق JSON التالي:
{
  "title": "عنوان التشخيص",
  "category": "فئة المرض أو المشكلة",
  "urgency": "high|medium|low",
  "suggestions": ["اقتراح 1", "اقتراح 2", "اقتراح 3"],
  "expertSpecialty": "تخصص الخبير المطلوب"
}`
      : `Description du problème: ${description}
${culture ? `Culture: ${culture}` : ""}
${region ? `Région: ${region}` : ""}

Fournis un diagnostic au format JSON suivant:
{
  "title": "Titre du diagnostic",
  "category": "Catégorie de la maladie ou du problème",
  "urgency": "high|medium|low",
  "suggestions": ["Suggestion 1", "Suggestion 2", "Suggestion 3"],
  "expertSpecialty": "Spécialité de l'expert requis"
}`;

    const message = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: userPrompt }],
      system: systemPrompt,
    });

    const content = message.content[0];
    if (content.type !== "text") throw new Error("Invalid response");

    const raw = content.text.trim();
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found");

    const result = JSON.parse(jsonMatch[0]);

    res.json({
      title: result.title ?? (isAr ? "تشخيص غير محدد" : "Diagnostic indéterminé"),
      category: result.category ?? (isAr ? "غير محدد" : "Non déterminé"),
      urgency: ["high", "medium", "low"].includes(result.urgency) ? result.urgency : "medium",
      suggestions: Array.isArray(result.suggestions) ? result.suggestions : [],
      expertSpecialty: result.expertSpecialty ?? "Agronomie",
      culture: culture || null,
      region: region || null,
      analyzedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;

import { Router } from "express";
import OpenAI, { toFile } from "openai";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY ?? "",
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

router.post("/transcribe", async (req, res) => {
  try {
    const { audioBase64, mimeType = "audio/m4a", lang = "fr" } = req.body as {
      audioBase64: string;
      mimeType?: string;
      lang?: string;
    };

    if (!audioBase64 || audioBase64.length < 100) {
      res.status(400).json({ error: "Audio manquant ou invalide" });
      return;
    }

    const buffer = Buffer.from(audioBase64, "base64");
    const baseType = mimeType.split(";")[0].trim();
    const ext = baseType.includes("m4a") ? "m4a" : baseType.includes("wav") ? "wav" : baseType.includes("ogg") ? "ogg" : baseType.includes("webm") ? "webm" : "mp4";
    const file = await toFile(buffer, `audio.${ext}`, { type: baseType });

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "gpt-4o-mini-transcribe",
      language: lang === "ar" ? "ar" : "fr",
    });

    res.json({ text: transcription.text });
  } catch (err: any) {
    res.status(500).json({ error: "Erreur de transcription" });
  }
});

export default router;

import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.ZYPO_MODEL || "gemini-2.5-flash";

app.use(cors());
app.use(express.json({ limit: "15mb" }));

const PROMPTS = {
  chat: "Eres ZYPO, directo y claro.",
  vision: "Eres ZYPO. Analiza lo que se ve en la pantalla o cámara.",
  voice: "Eres ZYPO en modo voz. Responde breve y natural.",
  research: "Eres ZYPO en modo investigación. Estructura en puntos claros.",
  photos: "Eres ZYPO. Analiza la foto y responde con precisión."
};

function parseDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "ZYPO server", provider: "gemini" });
});

app.post("/api/zypo", async (req, res) => {
  try {
    const { mode = "chat", prompt = "", imageBase64 = null } = req.body || {};
    if (!prompt.trim()) return res.status(400).json({ error: "Falta el texto." });
    if (!GEMINI_KEY) {
      return res.status(500).json({ error: "Falta GEMINI_API_KEY en el servidor." });
    }

    const parts = [{ text: prompt }];
    const parsedImage = parseDataUrl(imageBase64);
    if (parsedImage) {
      parts.push({
        inline_data: {
          mime_type: parsedImage.mimeType,
          data: parsedImage.data
        }
      });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_KEY)}`;

    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: PROMPTS[mode] || PROMPTS.chat }]
        },
        contents: [{ role: "user", parts }]
      })
    });

    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({
        error: data.error?.message || "Error del modelo de Gemini"
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "Sin respuesta.";

    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`ZYPO server en puerto ${PORT}`));

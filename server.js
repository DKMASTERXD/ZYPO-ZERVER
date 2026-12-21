import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.ZYPO_MODEL || "gpt-4.1-mini";

app.use(cors());
app.use(express.json({ limit: "15mb" }));

const PROMPTS = {
  chat: "Eres ZYPO, directo y claro.",
  vision: "Eres ZYPO. Analiza lo que se ve en la pantalla o cámara.",
  voice: "Eres ZYPO en modo voz. Responde breve y natural.",
  research: "Eres ZYPO en modo investigación. Estructura en puntos claros.",
  photos: "Eres ZYPO. Analiza la foto y responde con precisión."
};

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "ZYPO server" });
});

app.post("/api/zypo", async (req, res) => {
  try {
    const { mode = "chat", prompt = "", imageBase64 = null } = req.body || {};
    if (!prompt.trim()) return res.status(400).json({ error: "Falta el texto." });
    if (!API_KEY) return res.status(500).json({ error: "Falta OPENAI_API_KEY en el servidor." });

    const content = [{ type: "input_text", text: prompt }];
    if (imageBase64) content.push({ type: "input_image", image_url: imageBase64 });

    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        instructions: PROMPTS[mode] || PROMPTS.chat,
        input: [{ role: "user", content }]
      })
    });

    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data.error?.message || "Error del modelo" });

    const reply =
      data.output_text ||
      data.output?.flatMap((x) => x.content || []).find((c) => c.text)?.text ||
      "Sin respuesta.";

    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`ZYPO server en puerto ${PORT}`));

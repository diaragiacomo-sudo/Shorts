import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));

// Lazy initializer for Gemini client to prevent crashing on boot if key is missing
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not set correctly. AI features will fallback to offline mock engine.");
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// API endpoint for AI Voice/Chat Assistant
app.post("/api/ai/assistant", async (req, res) => {
  const { message, timeline } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  const ai = getGeminiClient();

  if (!ai) {
    // Offline smart fallback mock parser if no API key is available yet.
    // Extremely useful for initial setups
    let reply = "Fatto! Ho seguito la tua istruzione.";
    const lower = message.toLowerCase();
    const commands: any[] = [];

    if (lower.includes("testo") || lower.includes("scritt") || lower.includes("aggiungi")) {
      const matchText = message.match(/(?:testo|scrivi)\s+['"“](.+?)['"”]/i) || [null, "Short Video!"];
      const textVal = matchText[1] || "Nuovo Testo AI";
      reply = `Ho aggiunto il testo "${textVal}" alla tua timeline.`;
      commands.push({
        action: "add_text",
        params: {
          text: textVal,
          startTime: 2,
          duration: 6,
          color: "#ffff00",
          transition: "zoom"
        }
      });
    } else if (lower.includes("sticker") || lower.includes("adesivo")) {
      reply = "Ho aggiunto uno sticker 'Subscribe' alla timeline.";
      commands.push({
        action: "add_sticker",
        params: {
          stickerId: "subscribe",
          startTime: 1,
          duration: 5
        }
      });
    } else if (lower.includes("effetto") || lower.includes("filtro") || lower.includes("vhs") || lower.includes("glitch") || lower.includes("vintage")) {
      let filter = "vintage";
      if (lower.includes("vhs")) filter = "vhs";
      if (lower.includes("glitch")) filter = "glitch";
      reply = `Filtro video cambiato in: ${filter}.`;
      commands.push({
        action: "set_effect",
        params: { effect: filter }
      });
    } else {
      reply = `Ho analizzato le tue istruzioni vocali per montare il reel. Per fare modifiche avanzate, configura una chiave API Gemini in Secrets. Come posso aiutarti a pubblicare questo video da 40 secondi?`;
    }

    return res.json({
      message: reply,
      commands
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an expert AI Co-Pilot for a 40-second YouTube Shorts and Instagram Reels video editor.
Analyze the user's speech instruction/request: "${message}".
Current active timeline state: ${JSON.stringify(timeline || [])}.

Convert their voice instruction into a friendly Italian chat reply explaining what you are doing, + an optional list of video editing commands to apply to their timeline.
Supported editing commands (only suggest if requested or highly logical):
- add_text: params { "text": string, "startTime": number (0-40), "duration": number (default 5), "color": hexColorString (default '#ffffff'), "transition": "fade"|"slide"|"zoom"|"none" }
- add_sticker: params { "stickerId": "subscribe"|"fire"|"laughs"|"youtube"|"trending"|"cool", "startTime": number, "duration": number }
- set_effect: params { "effect": "vintage"|"vhs"|"glitch"|"noir"|"neon"|"cinematic"|"none" }

Provide your answer in strict JSON format. Include:
1. "message": string (An encouraging response in Italian)
2. "commands": array of commands as defined above`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: {
              type: Type.STRING,
              description: "Italian reply explaining the modification or assistance.",
            },
            commands: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  action: {
                    type: Type.STRING,
                    description: "add_text, add_sticker or set_effect",
                  },
                  params: {
                    type: Type.OBJECT,
                    description: "Dynamic parameters matching the edit action.",
                  },
                },
                required: ["action", "params"],
              },
            },
          },
          required: ["message"],
        },
      },
    });

    const bodyText = response.text || "{}";
    const data = JSON.parse(bodyText.trim());
    return res.json(data);
  } catch (error: any) {
    console.error("Gemini assistant error:", error);
    return res.status(500).json({ error: "Failed to generate AI instructions", details: error.message });
  }
});

// API endpoint for Web Search Grounding
app.post("/api/ai/search", async (req, res) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: "Query is required" });
  }

  const ai = getGeminiClient();

  if (!ai) {
    // Elegant fallbacks with realistic search descriptions
    return res.json({
      message: `[Offline Search for "${query}"] Ecco alcune informazioni utili per i tuoi shorts:
Le ricerche correlate mostrano che i contenuti dinamici, con forti hook visivi nei primi 3 secondi sono i più performanti. Potresti iniziare con una domanda d'impatto!`,
      searchUrls: [
        { title: "Youtube Shorts Best Practices", uri: "https://support.google.com/youtube" },
        { title: "Trending Audio & Design Assets", uri: "https://youtube.com/trends" }
      ]
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Search web for real-time accurate information regarding: "${query}". Respond in Italian summarizing the findings. Also include grounding web citations.`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text;
    const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const searchUrls = rawChunks.map((chunk: any) => ({
      title: chunk.web?.title || "Sito Web",
      uri: chunk.web?.uri || "#",
    })).filter((item: any) => item.uri !== "#");

    return res.json({
      message: text,
      searchUrls
    });
  } catch (error: any) {
    console.error("Gemini search error:", error);
    return res.status(500).json({ error: "Google search grounding failed", details: error.message });
  }
});

// Setup Vite Dev Server / Static deployment fallback
export default app;

async function run() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`YouTube Shorts AI App ready on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  run();
}

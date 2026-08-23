import { GoogleGenAI } from "@google/genai";

let client = null;

const getClient = () => {
  if (client) return client;

  const key = process.env.GEMINI_API_KEY;

  if (!key) return null;

  client = new GoogleGenAI({ apiKey: key });

  return client;
};

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export const isAIEnabled = () => !!process.env.GEMINI_API_KEY;

export const parseJSON = (text) => {
  let cleaned = (text || "").trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/```json\n?/g, "").replace(/```\n?$/g, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/```\n?/g, "");
  }
  return JSON.parse(cleaned.trim());
};

export const chatCompletion = async ({ system, user, temperature = 0.7 }) => {
  const c = getClient();
  if (!c) {
    return {
      ok: false,
      content:
        "Ai features are disabled - set gemini api key in the backend .env to enable real ai response",
    };
  }

  try {
    const res = await c.models.generateContent({
      model: MODEL,
      contents: user,
      config: {
        systemInstruction: system,
        temperature,
      },
    });
    return {
      ok: true,
      content: (res.text || "").trim(),
    };
  } catch (error) {
    console.error("Ai error", error.message);
    return {
      ok: false,
      content: "Ai request failed please try again later!",
    };
  }
};


export const SYSTEM_PROMPTS = {
    weekly:"you are a warm",
    suggestions:"you are a helpful coach",
    recovery:"you are a compassionate habit recovery coach",
    chat:"you are a helpful habit analysis",
    morning:"you are a warm"
}
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    if (retries > 0 && (error.message?.includes("429") || error.message?.includes("quota") || error.message?.includes("limit"))) {
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

export interface BodyAnalysis {
  shape: string;
  skinTone: string;
  description: string;
}

export interface FortuneAdvice {
  fortuneScore: number;
  summary: string; // Bilingual
  luckyColors: string[];
  luckyAccessories: string[];
  outfitStrategy: string; // Bilingual
  metaphysicalReason: string; // Bilingual - The "一本正经" reason
}

export async function analyzeUserPhoto(base64Image: string): Promise<BodyAnalysis> {
  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(",")[1],
              },
            },
            {
              text: "Analyze this person's face photo. Identify their skin tone and facial vibe (e.g., elegant, cool, sweet, mature). Return as JSON.",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shape: { type: Type.STRING, description: "Not used but kept for compatibility" },
            skinTone: { type: Type.STRING, description: "Detected skin tone" },
            description: { type: Type.STRING, description: "Brief description of facial vibe" },
          },
          required: ["shape", "skinTone", "description"],
        },
      },
    });

    return JSON.parse(response.text || "{}");
  });
}

export async function getFortuneAndOutfitAdvice(
  bazi: any,
  dailyBazi: any,
  body: BodyAnalysis,
  preferredStyle: string
): Promise<FortuneAdvice> {
  return withRetry(async () => {
    const prompt = `
      User Bazi: ${JSON.stringify(bazi)}
      Today's Bazi: ${JSON.stringify(dailyBazi)}
      User Vibe: ${JSON.stringify(body)}
      Preferred Style: ${preferredStyle}
      
      Based on Chinese Five Elements (Wu Xing) and Bazi theory, calculate today's fortune and provide outfit advice.
      
      Mapping Logic:
      - Metal (Gold/White): Metal glasses, silver necklaces, sequins, metallic fabrics.
      - Wood (Green): Linen, plaid, plant fragrance, floral patterns.
      - Water (Black/Blue): Leather, silk, dark denim, flowing silhouettes.
      - Fire (Red/Purple): Sharp tailoring, bold patterns, leather, knitwear.
      - Earth (Yellow/Brown): Earthy tones, ceramic jewelry, structured bags.

      IMPORTANT: 
      1. 'summary', 'outfitStrategy', 'metaphysicalReason', and each item in 'luckyAccessories' MUST be provided in BOTH Chinese and English (e.g., "项链 / Necklace").
      2. 'metaphysicalReason' should be a professional-sounding explanation linking the Bazi elements to specific clothing items.

      Return JSON with:
      - fortuneScore (0-100)
      - summary (Brief daily outlook, BILINGUAL)
      - luckyColors (Array of colors to wear)
      - luckyAccessories (Array of accessories, EACH BILINGUAL)
      - outfitStrategy (Detailed styling advice, BILINGUAL)
      - metaphysicalReason (Metaphysical explanation for the choices, BILINGUAL)
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fortuneScore: { type: Type.NUMBER },
            summary: { type: Type.STRING },
            luckyColors: { type: Type.ARRAY, items: { type: Type.STRING } },
            luckyAccessories: { type: Type.ARRAY, items: { type: Type.STRING } },
            outfitStrategy: { type: Type.STRING },
            metaphysicalReason: { type: Type.STRING },
          },
          required: ["fortuneScore", "summary", "luckyColors", "luckyAccessories", "outfitStrategy", "metaphysicalReason"],
        },
      },
    });

    return JSON.parse(response.text || "{}");
  });
}

export async function generateOutfitCollage(
  advice: FortuneAdvice,
  style: string
): Promise<string> {
  return withRetry(async () => {
    const prompt = `
      A high-end fashion outfit collage (flat lay) in the style of a Xiaohongshu (RED) or Pinterest post.
      The background is clean, minimal, and either white, light gray, or a soft tone matching: ${advice.luckyColors.join(", ")}.
      
      Composition:
      - Center: Main clothing items (top and bottom or a dress) in ${style} style.
      - Bottom: Matching shoes and a designer bag.
      - Sides/Corners: Soulful details like ${advice.luckyAccessories.join(", ")}, a bottle of perfume, and jewelry.
      
      The items should be neatly arranged as if for a professional fashion magazine spread. 
      Lighting is soft and even. No people, just the clothing and accessories.
      Incorporate the lucky colors: ${advice.luckyColors.join(", ")}.
      The aesthetic is clean, modern, and aspirational.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: prompt,
      config: {
        imageConfig: {
          aspectRatio: "3:4",
        },
      },
    });

    let imageUrl = "";
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        imageUrl = `data:image/png;base64,${part.inlineData.data}`;
        break;
      }
    }

    return imageUrl;
  });
}



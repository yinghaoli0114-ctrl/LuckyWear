import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

function getAI() {
  if (!aiInstance) {
    const apiKey = typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : undefined;
    
    if (!apiKey) {
      console.error("GEMINI_API_KEY is missing from environment variables.");
      throw new Error("GEMINI_API_KEY is not defined. Please configure it in the environment variables.");
    }
    
    try {
      aiInstance = new GoogleGenAI({ apiKey });
      console.log("GoogleGenAI initialized successfully.");
    } catch (e) {
      console.error("Failed to initialize GoogleGenAI:", e);
      throw e;
    }
  }
  return aiInstance;
}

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
    const ai = getAI();
    
    // Extract mimeType from base64 string
    const mimeTypeMatch = base64Image.match(/^data:(image\/[a-zA-Z+]+);base64,/);
    const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : "image/jpeg";
    const base64Data = base64Image.includes(",") ? base64Image.split(",")[1] : base64Image;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
          {
            text: `Analyze this person's face photo for fashion and style purposes. 
            1. Identify their skin tone (e.g., Fair, Medium, Tan, Deep).
            2. Identify their facial "vibe" or aesthetic (e.g., Elegant, Cool, Sweet, Mature, Minimalist).
            3. Provide a brief, poetic description of their style essence in Chinese.
            
            If you cannot clearly see a face, make a best guess based on the overall colors and atmosphere of the photo.
            Return the result as a JSON object.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shape: { type: Type.STRING, description: "Facial shape or structure" },
            skinTone: { type: Type.STRING, description: "Detected skin tone" },
            description: { type: Type.STRING, description: "Brief description of facial vibe in Chinese" },
          },
          required: ["shape", "skinTone", "description"],
        },
      },
    });

    try {
      const result = JSON.parse(response.text || "{}");
      return {
        shape: result.shape || "Standard",
        skinTone: result.skinTone || "Natural",
        description: result.description || "气质独特，风格百变 / Unique vibe, versatile style"
      };
    } catch (e) {
      console.error("Failed to parse analysis JSON:", e);
      return {
        shape: "Standard",
        skinTone: "Natural",
        description: "气质独特，风格百变 / Unique vibe, versatile style"
      };
    }
  });
}

export async function getFortuneAndOutfitAdvice(
  bazi: any,
  dailyBazi: any,
  body: BodyAnalysis,
  preferredStyle: string
): Promise<FortuneAdvice> {
  return withRetry(async () => {
    const ai = getAI();
    const prompt = `
      User Bazi: ${JSON.stringify(bazi)}
      Today's Bazi: ${JSON.stringify(dailyBazi)}
      User Vibe: ${body.description} (Skin Tone: ${body.skinTone})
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
    const ai = getAI();
    const prompt = `
      A high-end fashion outfit collage (flat lay) for a magazine.
      Style: ${style}.
      Colors: ${advice.luckyColors.join(", ")}.
      Key items to include: ${advice.luckyAccessories.join(", ")}.
      
      The background should be minimal and clean. 
      Arrange the clothes and accessories neatly. 
      No people in the image. 
      Aesthetic: Modern, chic, and high-fashion.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "3:4",
        },
      },
    });

    let imageUrl = "";
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!imageUrl) {
      throw new Error("No image generated by the model.");
    }

    return imageUrl;
  });
}



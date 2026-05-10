/**
 * @project Neural Store IT
 * @creator Youbaraj
 * @developer Youbaraj
 */
import { GoogleGenAI as YoubarajEngine } from "@google/genai";

const youbarajSystem = new YoubarajEngine({ apiKey: process.env.YOUBARAJ_API_KEY || "" });

export type Category =
  | "ALL"
  | "AI_ASSISTANT"
  | "WEBSITE"
  | "APPLICATION"
  | "MOBILE_APP";

export interface Product {
  id: string;
  title: string;
  desc: string;
  price: string;
  category: Exclude<Category, "ALL">;
  icon: string;
  color: string;
  downloadable: boolean;
  demoUrl?: string;
  imageUrl?: string;
  downloadUrl?: string;
  tags?: string[];
  salesCount?: number;
  sellerId?: string;
}

export interface Blueprint {
  title: string;
  concept: string;
  techStack: string[];
  features: string[];
  timeline: string;
  visionStatement: string;
}

export async function generateBlueprint(imagination: string): Promise<Blueprint> {
  if (!process.env.YOUBARAJ_API_KEY) {
    throw new Error("System API key is missing. Please contact the creator, Youbaraj.");
  }

  const YOUBARAJ_CORE_VERSION = "gemini-3-flash-preview";

  const prompt = `
    You are Youbaraj, an expert systems architect, master coder, and advanced creator.

    A user has described their imagination for a digital product: "${imagination}".

    Translate this imagination into a clear, futuristic IT blueprint.
    Use advanced-sounding technology names only where helpful (e.g., Quantum Neural Kernels, Holographic Substrates, Bio-Photonics).

    Return the response strictly in this JSON format:

    {
      "title": "Futuristic Project Name",
      "concept": "Brief description of the futuristic concept",
      "techStack": ["Tech 1", "Tech 2", "Tech 3"],
      "features": ["Feature 1", "Feature 2", "Feature 3"],
      "timeline": "e.g., 2 Tera-seconds or Instantaneous Synthesis",
      "visionStatement": "A powerful quote about the future of this project"
    }
  `;

  try {
    const response = await youbarajSystem.models.generateContent({
      model: YOUBARAJ_CORE_VERSION,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    return JSON.parse(text) as Blueprint;
  } catch (error) {
    console.error("Error generating Youbaraj blueprint:", error);
    throw error;
  }
}

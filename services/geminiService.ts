
import { GoogleGenAI } from "@google/genai";

export const generateAnnouncement = async (topic: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Buatkan pengumuman resmi dan sopan untuk warga lingkungan RT tentang: ${topic}. Gunakan gaya bahasa Indonesia yang ramah namun berwibawa. Sertakan salam pembuka dan penutup.`,
    });
    return response.text || "Gagal membuat pengumuman secara otomatis.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Terjadi kesalahan saat menghubungi asisten AI.";
  }
};

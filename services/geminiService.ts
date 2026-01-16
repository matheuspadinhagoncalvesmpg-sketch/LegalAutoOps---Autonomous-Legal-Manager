import { GoogleGenAI, Type } from "@google/genai";
import { SYSTEM_PROMPT } from "../constants";
import { PublicationAnalysis } from "../types";

// Initialize the API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const analysisSchema = {
  type: Type.ARRAY,
  description: "Lista de publicações jurídicas extraídas.",
  items: {
    type: Type.OBJECT,
    properties: {
      tipo_ato: {
        type: Type.STRING,
        enum: ["SENTENÇA", "ACÓRDÃO", "DECISÃO", "DESPACHO", "ATO ORDINATÓRIO"],
        description: "Classificação do ato."
      },
      resumo_analitico: {
        type: Type.STRING,
        description: "Resumo do teor do ato (max 2 frases)."
      },
      acao_sugerida: {
        type: Type.STRING,
        description: "Ação processual imediata."
      },
      urgencia_decisoria: {
        type: Type.BOOLEAN,
        description: "True se for Sentença, Acórdão ou Liminar."
      },
      // prazo_lei_dias removed to speed up and simplify
      processo_numero: {
        type: Type.STRING,
        description: "Número CNJ.",
        nullable: true
      },
      polo_ativo: {
        type: Type.STRING,
        description: "Autor/Reclamante.",
        nullable: true
      },
      polo_passivo: {
        type: Type.STRING,
        description: "Réu/Reclamada.",
        nullable: true
      },
      destinatario: {
        type: Type.STRING,
        description: "Quem deve cumprir.",
        nullable: true
      }
    },
    required: ["tipo_ato", "resumo_analitico", "acao_sugerida", "urgencia_decisoria"],
  }
};

export const analyzeDocument = async (base64Data: string, mimeType: string): Promise<PublicationAnalysis[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        thinkingConfig: { thinkingBudget: 0 }
      },
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: "Extrair metadados JSON das publicações com resumo."
          }
        ]
      }
    });

    let text = response.text;
    if (!text) {
        throw new Error("Empty response from Gemini");
    }

    // Safety: Remove Markdown code blocks if present
    if (text.startsWith("```")) {
      text = text.replace(/```json|```/g, "").trim();
    }

    return JSON.parse(text) as PublicationAnalysis[];

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return []; 
  }
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      if (!result || !result.includes(',')) {
        reject(new Error("Failed to read file data"));
        return;
      }
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};
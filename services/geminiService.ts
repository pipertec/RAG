import { GoogleGenAI, Modality, Part } from "@google/genai";
import { FileReference } from "../types";

const API_KEY = process.env.API_KEY || '';

// Initialize client securely
const createClient = () => {
  if (!API_KEY) {
    throw new Error("API Key is missing.");
  }
  return new GoogleGenAI({ apiKey: API_KEY });
};

export const generateChatResponse = async (
  prompt: string,
  files: FileReference[],
  history: { role: string; parts: Part[] }[]
): Promise<string> => {
  const ai = createClient();
  
  // Construct the system instruction to act as a RAG bot
  const systemInstruction = `You are a helpful, knowledgeable AI assistant. 
  You have access to a set of files provided by the user from their Google Drive. 
  Your goal is to answer the user's questions utilizing ONLY the information found within these files. 
  If the answer cannot be found in the provided files, politely state that you cannot find the information in the source documents.
  Respond in a fluent, soothing, and professional manner.`;

  // Prepare file parts for the current message context
  // Note: For a true RAG with massive files, we'd use the File API. 
  // For this "Folder RAG" demo, we inline them into the context if they fit, 
  // or assume the user has selected a reasonable amount of content.
  const fileParts: Part[] = files.map(f => ({
    inlineData: {
      mimeType: f.mimeType,
      data: f.data
    }
  }));

  const textPart: Part = { text: prompt };
  
  // Combine files and text for the current turn
  // In a multi-turn chat, we might want to avoid re-sending files every time if caching was enabled,
  // but for simplicity here we send them with the query or rely on client-side history management.
  // Best practice for "Context" in this simple setup: Add files to the USER message.
  
  const contents = [
    ...history,
    {
      role: 'user',
      parts: [...fileParts, textPart]
    }
  ];

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-lite',
    contents: contents,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingBudget: 1024 }, // Enable some reasoning for RAG
    }
  });

  return response.text || "I'm sorry, I couldn't generate a response.";
};

export const generateSpeech = async (text: string): Promise<string> => {
  const ai = createClient();
  
  // Truncate text if it's too long for a single TTS pass (latency optimization)
  const speechText = text.length > 500 ? text.substring(0, 500) + "..." : text;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: speechText }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Fenrir' }, // Fenrir is often deep and soothing
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error("No audio data generated");
  }
  
  return base64Audio;
};

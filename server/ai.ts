import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function generateAIResponse(
  conversationHistory: Array<{ role: string; content: string }>,
  systemPrompt: string
): Promise<string> {
  try {
    const formattedHistory = conversationHistory
      .filter(msg => msg.role !== 'system')
      .map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        content: msg.content,
      }));

    const lastMessage = conversationHistory[conversationHistory.length - 1];
    
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        ...formattedHistory.slice(0, -1).map(msg => ({
          role: msg.role,
          parts: [{ text: msg.content }],
        })),
        {
          role: 'user',
          parts: [{ text: lastMessage.content }],
        },
      ],
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 1000,
        temperature: 0.9,
      },
    });
    
    return response.text || '';
  } catch (error) {
    console.error("Error generating AI response:", error);
    throw new Error("Failed to generate AI response");
  }
}

export async function streamAIResponse(
  conversationHistory: Array<{ role: string; content: string }>,
  systemPrompt: string,
  onChunk: (chunk: string) => void
): Promise<void> {
  try {
    const formattedHistory = conversationHistory
      .filter(msg => msg.role !== 'system')
      .map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        content: msg.content,
      }));

    const lastMessage = conversationHistory[conversationHistory.length - 1];
    
    const stream = await genAI.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [
        ...formattedHistory.slice(0, -1).map(msg => ({
          role: msg.role,
          parts: [{ text: msg.content }],
        })),
        {
          role: 'user',
          parts: [{ text: lastMessage.content }],
        },
      ],
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 1000,
        temperature: 0.9,
      },
    });

    for await (const chunk of stream) {
      if (chunk.text) {
        onChunk(chunk.text);
      }
    }
  } catch (error) {
    console.error("Error streaming AI response:", error);
    throw new Error("Failed to stream AI response");
  }
}

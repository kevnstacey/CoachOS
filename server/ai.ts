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

export type SessionPrepData = {
  clientName: string;
  goals: Array<{
    title: string;
    description: string | null;
    completed: boolean;
    progress: number;
    priority: string | null;
  }>;
  checkIns: Array<{
    createdAt: Date;
    mood: number;
    energy: number;
    focus: number;
    progressNotes: string | null;
    challenges: string | null;
    gratitude: string | null;
  }>;
  recentMessages: Array<{
    content: string;
    createdAt: Date;
    from: 'coach' | 'client';
  }>;
  exerciseCompletionRate?: number;
};

export type SessionInsights = {
  progressSummary: string;
  keyWins: string[];
  challengesIdentified: string[];
  discussionTopics: string[];
  suggestedActions: string[];
  emotionalWellbeing: string;
};

export async function generateSessionPrepInsights(
  data: SessionPrepData
): Promise<SessionInsights> {
  try {
    const systemPrompt = `You are an expert executive coach AI assistant helping a coach prepare for a coaching session. 
    
Your task is to analyze the client's recent data and provide actionable insights that will help the coach have a productive, meaningful session.

Focus on:
1. Overall progress and momentum
2. Recent wins and achievements
3. Challenges and obstacles
4. Emotional/mental wellbeing patterns
5. Important topics for discussion
6. Suggested coaching actions

Provide your response in JSON format with these keys:
- progressSummary: A brief 2-3 sentence overview
- keyWins: Array of 2-4 recent achievements or positive developments
- challengesIdentified: Array of 2-4 current challenges or obstacles
- discussionTopics: Array of 3-5 specific topics to explore in the session
- suggestedActions: Array of 2-4 coaching interventions or next steps to consider
- emotionalWellbeing: A brief assessment of the client's current emotional state

Be specific, actionable, and focus on what will help the coach provide the best support.`;

    const userPrompt = `Analyze this client data and provide session prep insights:

CLIENT: ${data.clientName}

ACTIVE GOALS (${data.goals.length}):
${data.goals.map(g => `- ${g.title} (${g.completed ? 'completed' : 'active'}, ${g.progress}% complete, priority: ${g.priority || 'medium'})${g.description ? '\n  ' + g.description : ''}`).join('\n')}

RECENT CHECK-INS (${data.checkIns.length}):
${data.checkIns.slice(0, 5).map(c => `- ${c.createdAt.toISOString().split('T')[0]}: Mood ${c.mood}/10, Energy ${c.energy}/10, Focus ${c.focus}/10
  ${c.progressNotes ? 'Progress: ' + c.progressNotes : ''}
  ${c.challenges ? 'Challenges: ' + c.challenges : ''}
  ${c.gratitude ? 'Gratitude: ' + c.gratitude : ''}`).join('\n')}

RECENT MESSAGES (${data.recentMessages.length}):
${data.recentMessages.slice(0, 10).map(m => `- ${m.from === 'coach' ? 'Coach' : data.clientName} (${m.createdAt.toISOString().split('T')[0]}): ${m.content.substring(0, 200)}${m.content.length > 200 ? '...' : ''}`).join('\n')}

${data.exerciseCompletionRate !== undefined ? `EXERCISE COMPLETION RATE: ${Math.round(data.exerciseCompletionRate * 100)}%` : ''}

Provide structured JSON insights for the upcoming coaching session.`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 2000,
        temperature: 0.7,
        responseMimeType: "application/json",
      },
    });

    const text = response.text || '{}';
    const cleanedText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const insights: SessionInsights = JSON.parse(cleanedText);

    return insights;
  } catch (error) {
    console.error("Error generating session prep insights:", error);
    throw new Error("Failed to generate session insights");
  }
}

export type SessionAnalysisData = {
  sessionTitle: string;
  clientName: string;
  sessionDate: Date;
  duration: number;
  notes: string | null;
  outcomes: string | null;
};

export type SessionAnalysis = {
  summary: string;
  keyInsights: string[];
  followUpActions: string[];
  emotionalTone: string;
  progressIndicators: string[];
};

export async function generateSessionAnalysis(
  data: SessionAnalysisData
): Promise<SessionAnalysis> {
  try {
    const systemPrompt = `You are an expert executive coach AI assistant analyzing a coaching session that just concluded.

Your task is to analyze the session notes and outcomes to provide actionable insights for the coach.

Focus on:
1. Key themes and patterns from the session
2. Client's emotional state and engagement
3. Progress indicators and breakthroughs
4. Follow-up actions and next steps
5. Areas requiring attention

Provide your response in JSON format with these keys:
- summary: A brief 2-3 sentence overview of the session
- keyInsights: Array of 3-5 important insights or observations from the session
- followUpActions: Array of 3-5 specific follow-up actions for the coach or client
- emotionalTone: A brief assessment of the client's emotional state during the session
- progressIndicators: Array of 2-4 signs of progress or areas of growth observed

Be specific, actionable, and supportive in your analysis.`;

    const userPrompt = `Analyze this coaching session and provide insights:

SESSION: ${data.sessionTitle}
CLIENT: ${data.clientName}
DATE: ${data.sessionDate.toISOString().split('T')[0]}
DURATION: ${data.duration} minutes

SESSION NOTES:
${data.notes || 'No notes recorded'}

OUTCOMES & ACTION ITEMS:
${data.outcomes || 'No outcomes recorded'}

Provide structured JSON analysis of this coaching session.`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 1500,
        temperature: 0.7,
        responseMimeType: "application/json",
      },
    });

    const text = response.text || '{}';
    const cleanedText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const analysis: SessionAnalysis = JSON.parse(cleanedText);

    return analysis;
  } catch (error) {
    console.error("Error generating session analysis:", error);
    throw new Error("Failed to generate session analysis");
  }
}

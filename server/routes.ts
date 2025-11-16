import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { z } from "zod";
import { insertGoalSchema, insertCheckInSchema, insertResourceSchema, insertExerciseSchema, insertMessageSchema, insertInvitationSchema, insertCoachAiSettingsSchema, insertClientAiOverridesSchema } from "@shared/schema";
import { generateAIResponse, streamAIResponse } from "./ai";
import { setupWebSocket } from "./websocket";
import crypto from "crypto";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";

function generateInvitationCode(): string {
  return crypto.randomBytes(16).toString('hex');
}

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const coach = await storage.getCoach(userId);
      const client = await storage.getClient(userId);

      const needsOnboarding = client && !client.coachId;

      res.json({
        ...user,
        coach,
        client,
        needsOnboarding,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post('/api/become-coach', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const user = await storage.updateUserRole(userId, 'coach');
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const existingCoach = await storage.getCoach(userId);
      if (existingCoach) {
        return res.json({ coach: existingCoach });
      }

      const coach = await storage.createCoach({
        userId,
        businessName: req.body.businessName,
        specialization: req.body.specialization,
      });

      res.json({ coach });
    } catch (error) {
      console.error("Error creating coach:", error);
      res.status(500).json({ message: "Failed to create coach profile" });
    }
  });

  app.patch('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const updates: Partial<{
        firstName: string;
        lastName: string;
        phoneNumber: string;
        bio: string;
      }> = {};

      if (req.body.firstName) updates.firstName = req.body.firstName;
      if (req.body.lastName) updates.lastName = req.body.lastName;
      if (req.body.phoneNumber !== undefined) updates.phoneNumber = req.body.phoneNumber;
      if (req.body.bio !== undefined) updates.bio = req.body.bio;

      const user = await storage.updateUser(userId, updates);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.get('/api/clients', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const clientRecords = await storage.getClientsByCoach(coach.id);
      
      const clientsWithUsers = await Promise.all(
        clientRecords.map(async (client) => {
          const user = await storage.getUser(client.userId);
          const goals = await storage.getGoals(client.id);
          const recentCheckIns = await storage.getCheckIns(client.id, 7);
          
          return {
            ...client,
            user,
            goals,
            recentCheckIns,
            goalsCompleted: goals.filter(g => g.completed).length,
            totalGoals: goals.length,
          };
        })
      );

      res.json(clientsWithUsers);
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.get('/api/coach/clients', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const clientsWithMetrics = await storage.getClientsWithMetrics(coach.id);
      res.json(clientsWithMetrics);
    } catch (error) {
      console.error("Error fetching clients with metrics:", error);
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.get('/api/coach/analytics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const analytics = await storage.getPracticeAnalytics(coach.id);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching practice analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.get('/api/coach/ai-settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const settings = await storage.getCoachAiSettings(coach.id);
      res.json(settings || null);
    } catch (error) {
      console.error("Error fetching AI settings:", error);
      res.status(500).json({ message: "Failed to fetch AI settings" });
    }
  });

  app.put('/api/coach/ai-settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const validatedSettings = insertCoachAiSettingsSchema.parse({
        ...req.body,
        coachId: coach.id,
      });

      const settings = await storage.upsertCoachAiSettings(validatedSettings);
      res.json(settings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid AI settings data", errors: error.errors });
      }
      console.error("Error updating AI settings:", error);
      res.status(500).json({ message: "Failed to update AI settings" });
    }
  });

  app.get('/api/coach/clients/:clientId/ai-overrides', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      const { clientId } = req.params;
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const client = await storage.getClientById(clientId);
      if (!client || client.coachId !== coach.id) {
        return res.status(403).json({ message: "Client not found or not assigned to this coach" });
      }

      const overrides = await storage.getClientAiOverrides(clientId);
      res.json(overrides || null);
    } catch (error) {
      console.error("Error fetching client AI overrides:", error);
      res.status(500).json({ message: "Failed to fetch client AI overrides" });
    }
  });

  app.put('/api/coach/clients/:clientId/ai-overrides', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      const { clientId } = req.params;
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const client = await storage.getClientById(clientId);
      if (!client || client.coachId !== coach.id) {
        return res.status(403).json({ message: "Client not found or not assigned to this coach" });
      }

      const validatedOverrides = insertClientAiOverridesSchema.parse({
        ...req.body,
        clientId,
        coachId: coach.id,
      });

      const overrides = await storage.upsertClientAiOverrides(validatedOverrides);
      res.json(overrides);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid AI overrides data", errors: error.errors });
      }
      console.error("Error updating client AI overrides:", error);
      res.status(500).json({ message: "Failed to update client AI overrides" });
    }
  });

  app.delete('/api/coach/clients/:clientId/ai-overrides', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      const { clientId } = req.params;
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const client = await storage.getClientById(clientId);
      if (!client || client.coachId !== coach.id) {
        return res.status(403).json({ message: "Client not found or not assigned to this coach" });
      }

      await storage.deleteClientAiOverrides(clientId);
      res.json({ message: "AI overrides deleted successfully" });
    } catch (error) {
      console.error("Error deleting client AI overrides:", error);
      res.status(500).json({ message: "Failed to delete client AI overrides" });
    }
  });

  app.get('/api/coach/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const conversations = await storage.getCoachConversations(coach.id);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get('/api/client/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const conversations = await storage.getClientConversations(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching client conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get('/api/conversations/:conversationId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const { conversationId } = req.params;
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const participants = conversationId.split('_').sort();
      if (participants.length !== 2 || !participants.includes(userId)) {
        return res.status(403).json({ message: "Unauthorized access to conversation" });
      }

      const conversationMessages = await storage.getConversationMessages(conversationId);
      res.json(conversationMessages);
    } catch (error) {
      console.error("Error fetching conversation messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/conversations/:conversationId/read', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { conversationId } = req.params;
      
      const participants = conversationId.split('_').sort();
      if (participants.length !== 2 || !participants.includes(userId)) {
        return res.status(403).json({ message: "Unauthorized access to conversation" });
      }

      await storage.markConversationAsRead(conversationId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking conversation as read:", error);
      res.status(500).json({ message: "Failed to mark conversation as read" });
    }
  });

  app.post('/api/coach/goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const validatedData = insertGoalSchema.parse(req.body);
      
      const client = await storage.getClientById(validatedData.clientId);
      if (!client || client.coachId !== coach.id) {
        return res.status(403).json({ message: "Unauthorized: Client does not belong to this coach" });
      }

      const goal = await storage.createGoal({
        ...validatedData,
        coachId: coach.id,
      });

      res.json(goal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid goal data", errors: error.errors });
      }
      console.error("Error creating goal:", error);
      res.status(500).json({ message: "Failed to create goal" });
    }
  });

  app.get('/api/coach/clients/:clientId/timeline', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const { clientId } = req.params;
      
      const client = await storage.getClientById(clientId);
      if (!client || client.coachId !== coach.id) {
        return res.status(403).json({ message: "Unauthorized access to client data" });
      }

      const timeline = await storage.getClientTimeline(clientId, coach.id);
      
      res.json(timeline);
    } catch (error) {
      console.error("Error fetching client timeline:", error);
      res.status(500).json({ message: "Failed to fetch client timeline" });
    }
  });

  app.post('/api/coach/clients/:clientId/session-prep', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const { clientId } = req.params;
      
      const client = await storage.getClientById(clientId);
      if (!client || client.coachId !== coach.id) {
        return res.status(403).json({ message: "Unauthorized access to client data" });
      }

      const user = await storage.getUser(client.userId);
      if (!user) {
        return res.status(404).json({ message: "Client user not found" });
      }

      const coachUser = await storage.getUser(coach.userId);
      if (!coachUser) {
        return res.status(404).json({ message: "Coach user not found" });
      }

      const goals = await storage.getGoals(clientId);
      const checkIns = await storage.getCheckIns(clientId);
      const conversations = await storage.getCoachConversations(coach.id);
      
      const clientConversations = conversations.filter(c => c.clientUserId === client.userId);
      
      const recentMessages: Array<{ content: string; createdAt: Date; from: 'coach' | 'client' }> = [];
      for (const conv of clientConversations) {
        const messages = await storage.getConversationMessages(conv.conversationId);
        recentMessages.push(...messages.map(m => ({
          content: m.content,
          createdAt: m.createdAt,
          from: m.senderId === coachUser.id ? 'coach' as const : 'client' as const,
        })));
      }
      recentMessages.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      const exerciseAssignments = await storage.getExerciseAssignments(clientId);
      const exerciseCompletionRate = exerciseAssignments.length > 0
        ? exerciseAssignments.filter(a => a.status === 'completed').length / exerciseAssignments.length
        : undefined;

      const prepData: import('./ai').SessionPrepData = {
        clientName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Client',
        goals: goals.map(g => ({
          title: g.title,
          description: g.description,
          completed: g.completed,
          progress: g.progress,
          priority: g.priority,
        })),
        checkIns: checkIns.map(c => ({
          createdAt: c.createdAt,
          mood: c.mood,
          energy: c.energy,
          focus: c.focus,
          progressNotes: c.progressNotes,
          challenges: c.challenges,
          gratitude: c.gratitude,
        })),
        recentMessages: recentMessages.slice(0, 20),
        exerciseCompletionRate,
      };

      const insights = await import('./ai').then(m => m.generateSessionPrepInsights(prepData));
      
      res.json(insights);
    } catch (error) {
      console.error("Error generating session prep:", error);
      res.status(500).json({ message: "Failed to generate session prep insights" });
    }
  });

  app.get('/api/coach/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'coach') {
        return res.status(403).json({ message: "Only coaches can access this endpoint" });
      }

      const coach = await storage.getCoach(userId);
      if (!coach) {
        return res.status(404).json({ message: "Coach not found" });
      }

      const sessions = await storage.getStrategySessions(coach.id);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching strategy sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  app.post('/api/coach/sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'coach') {
        return res.status(403).json({ message: "Only coaches can create sessions" });
      }

      const coach = await storage.getCoach(userId);
      if (!coach) {
        return res.status(404).json({ message: "Coach not found" });
      }

      const { insertStrategySessionSchema } = await import("@shared/schema");
      const validatedData = insertStrategySessionSchema.parse(req.body);

      const client = await storage.getClientById(validatedData.clientId);
      if (!client || client.coachId !== coach.id) {
        return res.status(403).json({ message: "Client does not belong to this coach" });
      }

      const session = await storage.createStrategySession({
        ...validatedData,
        coachId: coach.id,
      });

      res.status(201).json(session);
    } catch (error: any) {
      console.error("Error creating strategy session:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid session data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  app.get('/api/coach/sessions/:sessionId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'coach') {
        return res.status(403).json({ message: "Only coaches can access this endpoint" });
      }

      const coach = await storage.getCoach(userId);
      if (!coach) {
        return res.status(404).json({ message: "Coach not found" });
      }

      const session = await storage.getStrategySessionById(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.coachId !== coach.id) {
        return res.status(403).json({ message: "Unauthorized to access this session" });
      }

      res.json(session);
    } catch (error) {
      console.error("Error fetching strategy session:", error);
      res.status(500).json({ message: "Failed to fetch session" });
    }
  });

  app.patch('/api/coach/sessions/:sessionId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'coach') {
        return res.status(403).json({ message: "Only coaches can update sessions" });
      }

      const coach = await storage.getCoach(userId);
      if (!coach) {
        return res.status(404).json({ message: "Coach not found" });
      }

      const session = await storage.getStrategySessionById(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.coachId !== coach.id) {
        return res.status(403).json({ message: "Unauthorized to update this session" });
      }

      const { insertStrategySessionSchema } = await import("@shared/schema");
      const validatedData = insertStrategySessionSchema.partial().parse(req.body);

      const updated = await storage.updateStrategySession(req.params.sessionId, validatedData);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating strategy session:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid session data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update session" });
    }
  });

  app.delete('/api/coach/sessions/:sessionId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'coach') {
        return res.status(403).json({ message: "Only coaches can delete sessions" });
      }

      const coach = await storage.getCoach(userId);
      if (!coach) {
        return res.status(404).json({ message: "Coach not found" });
      }

      const session = await storage.getStrategySessionById(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.coachId !== coach.id) {
        return res.status(403).json({ message: "Unauthorized to delete this session" });
      }

      await storage.deleteStrategySession(req.params.sessionId);
      res.json({ message: "Session deleted successfully" });
    } catch (error) {
      console.error("Error deleting strategy session:", error);
      res.status(500).json({ message: "Failed to delete session" });
    }
  });

  app.post('/api/coach/sessions/:sessionId/analyze', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const { sessionId } = req.params;
      
      const session = await storage.getStrategySessionById(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.coachId !== coach.id) {
        return res.status(403).json({ message: "Unauthorized access to session" });
      }

      const client = await storage.getClientById(session.clientId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const user = await storage.getUser(client.userId);
      if (!user) {
        return res.status(404).json({ message: "Client user not found" });
      }

      const analysisData: import('./ai').SessionAnalysisData = {
        sessionTitle: session.title,
        clientName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Client',
        sessionDate: session.scheduledAt,
        duration: session.duration,
        notes: session.notes,
        outcomes: session.outcomes,
      };

      const analysis = await import('./ai').then(m => m.generateSessionAnalysis(analysisData));
      
      await storage.updateStrategySession(sessionId, {
        aiAnalysis: analysis,
      });

      res.json(analysis);
    } catch (error) {
      console.error("Error generating session analysis:", error);
      res.status(500).json({ message: "Failed to generate session analysis" });
    }
  });

  app.get('/api/client/overview', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const overview = await storage.getClientOverview(userId);
      res.json(overview);
    } catch (error) {
      console.error("Error fetching client overview:", error);
      res.status(500).json({ message: "Failed to fetch client overview" });
    }
  });

  app.get('/api/client/goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const goals = await storage.getGoals(client.id);
      res.json(goals);
    } catch (error) {
      console.error("Error fetching client goals:", error);
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post('/api/client/goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can create goals" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      if (!client.coachId) {
        return res.status(400).json({ message: "You must be assigned to a coach before creating goals" });
      }

      const validatedGoal = insertGoalSchema.parse({
        ...req.body,
        clientId: client.id,
        coachId: client.coachId,
      });

      const goal = await storage.createGoal(validatedGoal);
      res.json(goal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid goal data", errors: error.errors });
      }
      console.error("Error creating client goal:", error);
      res.status(500).json({ message: "Failed to create goal" });
    }
  });

  app.patch('/api/goals/:id/progress', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { progress } = req.body;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (typeof progress !== 'number' || progress < 0 || progress > 100) {
        return res.status(400).json({ message: "Progress must be a number between 0 and 100" });
      }

      const existingGoal = await storage.getGoalById(id);
      if (!existingGoal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      if (user.role === 'client') {
        const client = await storage.getClient(userId);
        if (!client || existingGoal.clientId !== client.id) {
          return res.status(403).json({ message: "You can only update your own goals" });
        }
      } else if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach || existingGoal.coachId !== coach.id) {
          return res.status(403).json({ message: "You can only update goals for your clients" });
        }
      }

      const updates: any = { progress };
      if (progress === 100 && !existingGoal.completed) {
        updates.completed = true;
        updates.completedAt = new Date();
      } else if (progress < 100 && existingGoal.completed) {
        updates.completed = false;
        updates.completedAt = null;
      }

      const updatedGoal = await storage.updateGoal(id, updates);
      res.json(updatedGoal);
    } catch (error) {
      console.error("Error updating goal progress:", error);
      res.status(500).json({ message: "Failed to update goal progress" });
    }
  });

  app.get('/api/client/check-ins', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const limit = parseInt(req.query.limit as string) || 30;
      const checkIns = await storage.getCheckIns(client.id, limit);
      res.json(checkIns);
    } catch (error) {
      console.error("Error fetching client check-ins:", error);
      res.status(500).json({ message: "Failed to fetch check-ins" });
    }
  });

  app.post('/api/client/check-ins', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can submit check-ins" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      if (!client.coachId) {
        return res.status(400).json({ message: "Client must be assigned to a coach to submit check-ins" });
      }

      const validatedData = insertCheckInSchema.parse(req.body);
      
      const checkIn = await storage.createCheckIn({
        ...validatedData,
        clientId: client.id,
        coachId: client.coachId,
      });

      res.json(checkIn);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid check-in data", errors: error.errors });
      }
      console.error("Error creating check-in:", error);
      res.status(500).json({ message: "Failed to create check-in" });
    }
  });

  app.get('/api/client/ai/conversation', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const conversation = await storage.getAiConversation(client.id);
      res.json(conversation || { messages: [] });
    } catch (error) {
      console.error("Error fetching AI conversation:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  app.post('/api/client/ai/chat', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can use AI chat" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      if (!client.coachId) {
        return res.status(400).json({ message: "Client must be assigned to a coach to use AI companion" });
      }

      const { message } = req.body;
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }

      let conversation = await storage.getAiConversation(client.id);
      let messages = conversation?.messages || [];

      messages.push({ role: 'user', content: message });

      const systemPrompt = `You are a supportive AI coaching companion helping this client with their personal and professional development. Your role is to:
- Help clients reflect on their goals and track progress
- Provide encouragement and accountability
- Ask thoughtful questions to deepen self-awareness
- Suggest actionable next steps
- Be empathetic, warm, and constructive

Keep responses concise (2-3 paragraphs max) and conversational. Focus on empowering the client to find their own solutions through guided reflection.`;

      const aiResponse = await generateAIResponse(messages, systemPrompt);
      messages.push({ role: 'assistant', content: aiResponse });

      if (conversation) {
        await storage.updateAiConversation(conversation.id, messages);
      } else {
        await storage.createAiConversation({
          clientId: client.id,
          coachId: client.coachId,
          messages,
        });
      }

      res.json({ message: aiResponse });
    } catch (error) {
      console.error("Error in client AI chat:", error);
      res.status(500).json({ message: "Failed to generate response" });
    }
  });

  app.post('/api/client/ai/chat/stream', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can use AI chat" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      if (!client.coachId) {
        return res.status(400).json({ message: "Client must be assigned to a coach to use AI companion" });
      }

      const { message } = req.body;
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }

      let conversation = await storage.getAiConversation(client.id);
      let messages = conversation?.messages || [];

      messages.push({ role: 'user', content: message });

      const systemPrompt = `You are a supportive AI coaching companion helping this client with their personal and professional development. Your role is to:
- Help clients reflect on their goals and track progress
- Provide encouragement and accountability
- Ask thoughtful questions to deepen self-awareness
- Suggest actionable next steps
- Be empathetic, warm, and constructive

Keep responses concise (2-3 paragraphs max) and conversational. Focus on empowering the client to find their own solutions through guided reflection.`;

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let fullResponse = '';

      await streamAIResponse(messages, systemPrompt, (chunk) => {
        fullResponse += chunk;
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      });

      messages.push({ role: 'assistant', content: fullResponse });

      if (conversation) {
        await storage.updateAiConversation(conversation.id, messages);
      } else {
        await storage.createAiConversation({
          clientId: client.id,
          coachId: client.coachId,
          messages,
        });
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error in client AI chat stream:", error);
      res.status(500).json({ message: "Failed to generate response" });
    }
  });

  app.get('/api/client/resources', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const resources = await storage.getClientResourcesWithEngagement(client.id);
      res.json(resources);
    } catch (error) {
      console.error("Error fetching client resources:", error);
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  app.post('/api/client/resources/:id/view', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const { id } = req.params;
      const engagement = await storage.markResourceViewed(id, client.id);

      if (!engagement) {
        return res.status(404).json({ message: "Resource not found or not assigned to you" });
      }

      res.json(engagement);
    } catch (error) {
      console.error("Error marking resource as viewed:", error);
      res.status(500).json({ message: "Failed to mark resource as viewed" });
    }
  });

  app.post('/api/client/resources/:id/complete', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.role !== 'client') {
        return res.status(403).json({ message: "Only clients can access this endpoint" });
      }

      const client = await storage.getClient(userId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      const { id } = req.params;
      const engagement = await storage.markResourceCompleted(id, client.id);

      if (!engagement) {
        return res.status(404).json({ message: "Resource not found or not assigned to you" });
      }

      res.json(engagement);
    } catch (error) {
      console.error("Error marking resource as completed:", error);
      res.status(500).json({ message: "Failed to mark resource as completed" });
    }
  });

  app.post('/api/clients', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const { userId: clientUserId } = req.body;
      
      if (!clientUserId) {
        return res.status(400).json({ message: "Client user ID is required" });
      }

      const existingUser = await storage.getUser(clientUserId);
      if (!existingUser) {
        return res.status(404).json({ message: "User not found. Client must have a CoachOS account first." });
      }

      const existingClient = await storage.getClient(clientUserId);
      if (existingClient) {
        return res.status(409).json({ message: "This user is already a client" });
      }

      const client = await storage.createClient({
        userId: clientUserId,
        coachId: coach.id,
        status: 'active',
      });

      await storage.updateUserRole(clientUserId, 'client');

      res.json(client);
    } catch (error) {
      console.error("Error creating client:", error);
      res.status(500).json({ message: "Failed to create client" });
    }
  });

  app.get('/api/goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let goals;
      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach) {
          return res.status(403).json({ message: "Coach profile not found" });
        }
        goals = await storage.getGoalsByCoach(coach.id);
      } else {
        const client = await storage.getClient(userId);
        if (!client) {
          return res.status(403).json({ message: "Client profile not found" });
        }
        goals = await storage.getGoals(client.id);
      }

      res.json(goals);
    } catch (error) {
      console.error("Error fetching goals:", error);
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post('/api/goals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const client = await storage.getClient(userId);
      
      if (!client) {
        return res.status(403).json({ message: "Client profile not found" });
      }

      if (!client.coachId) {
        return res.status(400).json({ message: "Client must be assigned to a coach to create goals" });
      }

      const validatedData = insertGoalSchema.parse(req.body);
      
      const goal = await storage.createGoal({
        ...validatedData,
        clientId: client.id,
        coachId: client.coachId,
      });

      res.json(goal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid goal data", errors: error.errors });
      }
      console.error("Error creating goal:", error);
      res.status(500).json({ message: "Failed to create goal" });
    }
  });

  app.patch('/api/goals/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const existingGoal = await storage.getGoalById(id);
      if (!existingGoal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach || existingGoal.coachId !== coach.id) {
          return res.status(403).json({ message: "Unauthorized access to goal" });
        }
      } else {
        const client = await storage.getClient(userId);
        if (!client || existingGoal.clientId !== client.id) {
          return res.status(403).json({ message: "Unauthorized access to goal" });
        }
      }

      const goal = await storage.updateGoal(id, req.body);
      res.json(goal);
    } catch (error) {
      console.error("Error updating goal:", error);
      res.status(500).json({ message: "Failed to update goal" });
    }
  });

  app.post('/api/goals/:id/toggle', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const existingGoal = await storage.getGoalById(id);
      if (!existingGoal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach || existingGoal.coachId !== coach.id) {
          return res.status(403).json({ message: "Unauthorized access to goal" });
        }
      } else {
        const client = await storage.getClient(userId);
        if (!client || existingGoal.clientId !== client.id) {
          return res.status(403).json({ message: "Unauthorized access to goal" });
        }
      }

      const goal = await storage.toggleGoalComplete(id);
      res.json(goal);
    } catch (error) {
      console.error("Error toggling goal:", error);
      res.status(500).json({ message: "Failed to toggle goal" });
    }
  });

  app.delete('/api/goals/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const existingGoal = await storage.getGoalById(id);
      if (!existingGoal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach || existingGoal.coachId !== coach.id) {
          return res.status(403).json({ message: "Unauthorized access to goal" });
        }
      } else {
        const client = await storage.getClient(userId);
        if (!client || existingGoal.clientId !== client.id) {
          return res.status(403).json({ message: "Unauthorized access to goal" });
        }
      }

      await storage.deleteGoal(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting goal:", error);
      res.status(500).json({ message: "Failed to delete goal" });
    }
  });

  app.get('/api/check-ins', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let checkIns;
      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach) {
          return res.status(403).json({ message: "Coach profile not found" });
        }
        checkIns = await storage.getCheckInsByCoach(coach.id, 100);
      } else {
        const client = await storage.getClient(userId);
        if (!client) {
          return res.status(403).json({ message: "Client profile not found" });
        }
        checkIns = await storage.getCheckIns(client.id, 30);
      }

      res.json(checkIns);
    } catch (error) {
      console.error("Error fetching check-ins:", error);
      res.status(500).json({ message: "Failed to fetch check-ins" });
    }
  });

  app.post('/api/check-ins', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const client = await storage.getClient(userId);
      
      if (!client) {
        return res.status(403).json({ message: "Client profile not found" });
      }

      const validatedData = insertCheckInSchema.parse(req.body);
      
      const checkIn = await storage.createCheckIn({
        ...validatedData,
        clientId: client.id,
        coachId: client.coachId,
      });

      res.json(checkIn);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid check-in data", errors: error.errors });
      }
      console.error("Error creating check-in:", error);
      res.status(500).json({ message: "Failed to create check-in" });
    }
  });

  app.get('/api/ai/conversation', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const client = await storage.getClient(userId);
      
      if (!client) {
        return res.status(403).json({ message: "Client profile not found" });
      }

      const conversation = await storage.getAiConversation(client.id);
      res.json(conversation || { messages: [] });
    } catch (error) {
      console.error("Error fetching AI conversation:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  app.post('/api/ai/chat', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const client = await storage.getClient(userId);
      
      if (!client) {
        return res.status(403).json({ message: "Client profile not found" });
      }

      if (!client.coachId) {
        return res.status(400).json({ message: "Client must be assigned to a coach to use AI companion" });
      }

      const { message } = req.body;
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }

      let conversation = await storage.getAiConversation(client.id);
      let messages = conversation?.messages || [];

      messages.push({ role: 'user', content: message });

      const systemPrompt = `You are a supportive AI coaching companion. Your role is to help clients reflect on their goals, track their progress, and navigate challenges. Be empathetic, encouraging, and ask thoughtful questions to help them gain insights. Keep responses concise and actionable.`;

      const aiResponse = await generateAIResponse(messages, systemPrompt);
      messages.push({ role: 'assistant', content: aiResponse });

      if (conversation) {
        await storage.updateAiConversation(conversation.id, messages);
      } else {
        await storage.createAiConversation({
          clientId: client.id,
          coachId: client.coachId,
          messages,
        });
      }

      res.json({ message: aiResponse });
    } catch (error) {
      console.error("Error in AI chat:", error);
      res.status(500).json({ message: "Failed to generate response" });
    }
  });

  app.post('/api/ai/chat/stream', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const client = await storage.getClient(userId);
      
      if (!client) {
        return res.status(403).json({ message: "Client profile not found" });
      }

      if (!client.coachId) {
        return res.status(400).json({ message: "Client must be assigned to a coach to use AI companion" });
      }

      const { message } = req.body;
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }

      let conversation = await storage.getAiConversation(client.id);
      let messages = conversation?.messages || [];

      messages.push({ role: 'user', content: message });

      const systemPrompt = `You are a supportive AI coaching companion. Your role is to help clients reflect on their goals, track their progress, and navigate challenges. Be empathetic, encouraging, and ask thoughtful questions to help them gain insights. Keep responses concise and actionable.`;

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let fullResponse = '';

      await streamAIResponse(messages, systemPrompt, (chunk) => {
        fullResponse += chunk;
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      });

      messages.push({ role: 'assistant', content: fullResponse });

      if (conversation) {
        await storage.updateAiConversation(conversation.id, messages);
      } else {
        await storage.createAiConversation({
          clientId: client.id,
          coachId: client.coachId,
          messages,
        });
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error in AI chat stream:", error);
      res.status(500).json({ message: "Failed to generate response" });
    }
  });

  app.get('/api/resources', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach) {
          return res.status(403).json({ message: "Coach profile not found" });
        }
        const resources = await storage.getResources(coach.id);
        return res.json(resources);
      } else {
        const client = await storage.getClient(userId);
        if (!client) {
          return res.status(403).json({ message: "Client profile not found" });
        }
        const resources = await storage.getPublishedResources(client.coachId);
        return res.json(resources);
      }
    } catch (error) {
      console.error("Error fetching resources:", error);
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  app.post('/api/resources', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can create resources" });
      }

      const validatedData = insertResourceSchema.parse(req.body);
      const resource = await storage.createResource({
        ...validatedData,
        coachId: coach.id,
      });

      res.json(resource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid resource data", errors: error.errors });
      }
      console.error("Error creating resource:", error);
      res.status(500).json({ message: "Failed to create resource" });
    }
  });

  app.patch('/api/resources/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can update resources" });
      }

      const { id } = req.params;
      const updates = req.body;
      const resource = await storage.updateResource(id, updates);

      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }

      res.json(resource);
    } catch (error) {
      console.error("Error updating resource:", error);
      res.status(500).json({ message: "Failed to update resource" });
    }
  });

  app.delete('/api/resources/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can delete resources" });
      }

      const { id } = req.params;
      await storage.deleteResource(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting resource:", error);
      res.status(500).json({ message: "Failed to delete resource" });
    }
  });

  app.get('/api/exercises', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach) {
          return res.status(403).json({ message: "Coach profile not found" });
        }
        const exercises = await storage.getExercises(coach.id);
        return res.json(exercises);
      } else {
        const client = await storage.getClient(userId);
        if (!client) {
          return res.status(403).json({ message: "Client profile not found" });
        }
        const exercises = await storage.getPublishedExercises(client.coachId);
        return res.json(exercises);
      }
    } catch (error) {
      console.error("Error fetching exercises:", error);
      res.status(500).json({ message: "Failed to fetch exercises" });
    }
  });

  app.post('/api/exercises', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can create exercises" });
      }

      const validatedData = insertExerciseSchema.parse(req.body);
      const exercise = await storage.createExercise({
        ...validatedData,
        coachId: coach.id,
      });

      res.json(exercise);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid exercise data", errors: error.errors });
      }
      console.error("Error creating exercise:", error);
      res.status(500).json({ message: "Failed to create exercise" });
    }
  });

  app.patch('/api/exercises/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can update exercises" });
      }

      const { id } = req.params;
      const updates = req.body;
      const exercise = await storage.updateExercise(id, updates);

      if (!exercise) {
        return res.status(404).json({ message: "Exercise not found" });
      }

      res.json(exercise);
    } catch (error) {
      console.error("Error updating exercise:", error);
      res.status(500).json({ message: "Failed to update exercise" });
    }
  });

  app.delete('/api/exercises/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can delete exercises" });
      }

      const { id } = req.params;
      await storage.deleteExercise(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting exercise:", error);
      res.status(500).json({ message: "Failed to delete exercise" });
    }
  });

  app.post('/api/invitations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can send invitations" });
      }

      const invitationCode = generateInvitationCode();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      const validatedData = insertInvitationSchema.parse({
        email: req.body.email,
        invitationCode,
        coachId: coach.id,
        status: 'pending',
        expiresAt,
      });

      const invitation = await storage.createInvitation(validatedData);

      res.json(invitation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid invitation data", errors: error.errors });
      }
      console.error("Error creating invitation:", error);
      res.status(500).json({ message: "Failed to create invitation" });
    }
  });

  app.get('/api/invitations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can view invitations" });
      }

      const invitations = await storage.getInvitationsByCoach(coach.id);
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching invitations:", error);
      res.status(500).json({ message: "Failed to fetch invitations" });
    }
  });

  app.get('/api/invitations/code/:code', async (req: any, res) => {
    try {
      const { code } = req.params;
      const invitation = await storage.getInvitationByCode(code);
      
      if (!invitation) {
        return res.status(404).json({ message: "Invitation not found" });
      }

      if (invitation.status !== 'pending') {
        return res.status(400).json({ message: "Invitation is no longer valid" });
      }

      if (new Date() > invitation.expiresAt) {
        return res.status(400).json({ message: "Invitation has expired" });
      }

      res.json(invitation);
    } catch (error) {
      console.error("Error fetching invitation:", error);
      res.status(500).json({ message: "Failed to fetch invitation" });
    }
  });

  app.post('/api/invitations/:code/accept', isAuthenticated, async (req: any, res) => {
    try {
      const { code } = req.params;
      const userId = req.user.claims.sub;
      
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const invitation = await storage.getInvitationByCode(code);
      
      if (!invitation) {
        return res.status(404).json({ message: "Invitation not found" });
      }

      if (invitation.status !== 'pending') {
        return res.status(400).json({ message: "Invitation is no longer valid" });
      }

      if (new Date() > invitation.expiresAt) {
        return res.status(400).json({ message: "Invitation has expired" });
      }

      if (currentUser.email !== invitation.email) {
        return res.status(403).json({ message: "This invitation was sent to a different email address" });
      }

      const existingClient = await storage.getClient(userId);
      if (existingClient && existingClient.coachId) {
        return res.status(400).json({ message: "You are already assigned to a coach" });
      }

      await storage.updateUserRole(userId, 'client');

      const client = await storage.createClient({
        userId,
        coachId: invitation.coachId,
      });

      await storage.updateInvitationStatus(invitation.id, 'accepted');

      const coach = await storage.getCoachById(invitation.coachId);

      res.json({ 
        client, 
        coach,
        message: "Invitation accepted successfully" 
      });
    } catch (error) {
      console.error("Error accepting invitation:", error);
      res.status(500).json({ message: "Failed to accept invitation" });
    }
  });

  app.post('/api/invitations/:id/revoke', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can revoke invitations" });
      }

      const { id } = req.params;
      const existingInvitation = await storage.getInvitationById(id);
      
      if (!existingInvitation || existingInvitation.coachId !== coach.id) {
        return res.status(404).json({ message: "Invitation not found or does not belong to you" });
      }

      if (existingInvitation.status !== 'pending') {
        return res.status(400).json({ message: "Only pending invitations can be revoked" });
      }

      const invitation = await storage.revokeInvitation(id);

      res.json(invitation);
    } catch (error) {
      console.error("Error revoking invitation:", error);
      res.status(500).json({ message: "Failed to revoke invitation" });
    }
  });

  app.get('/api/coach/exercises', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can access exercises" });
      }

      const exercises = await storage.getExercises(coach.id);
      res.json(exercises);
    } catch (error) {
      console.error("Error fetching exercises:", error);
      res.status(500).json({ message: "Failed to fetch exercises" });
    }
  });

  app.post('/api/coach/exercises', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can create exercises" });
      }

      const validatedData = insertExerciseSchema.parse({
        ...req.body,
        coachId: coach.id,
      });

      const exercise = await storage.createExercise(validatedData);
      res.json(exercise);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Error creating exercise:", error);
      res.status(500).json({ message: "Failed to create exercise" });
    }
  });

  app.get('/api/coach/exercises/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can access exercises" });
      }

      const { id } = req.params;
      const exercise = await storage.getExerciseById(id);

      if (!exercise || exercise.coachId !== coach.id) {
        return res.status(404).json({ message: "Exercise not found" });
      }

      res.json(exercise);
    } catch (error) {
      console.error("Error fetching exercise:", error);
      res.status(500).json({ message: "Failed to fetch exercise" });
    }
  });

  app.patch('/api/coach/exercises/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can update exercises" });
      }

      const { id } = req.params;
      const existingExercise = await storage.getExerciseById(id);

      if (!existingExercise || existingExercise.coachId !== coach.id) {
        return res.status(404).json({ message: "Exercise not found" });
      }

      const validatedData = insertExerciseSchema.partial().parse(req.body);
      const exercise = await storage.updateExercise(id, validatedData);

      res.json(exercise);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Error updating exercise:", error);
      res.status(500).json({ message: "Failed to update exercise" });
    }
  });

  app.delete('/api/coach/exercises/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can delete exercises" });
      }

      const { id } = req.params;
      const existingExercise = await storage.getExerciseById(id);

      if (!existingExercise || existingExercise.coachId !== coach.id) {
        return res.status(404).json({ message: "Exercise not found" });
      }

      await storage.deleteExercise(id);
      res.json({ message: "Exercise deleted successfully" });
    } catch (error) {
      console.error("Error deleting exercise:", error);
      res.status(500).json({ message: "Failed to delete exercise" });
    }
  });

  app.post('/api/coach/exercises/:id/assign', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can assign exercises" });
      }

      const { id } = req.params;
      const exercise = await storage.getExerciseById(id);

      if (!exercise || exercise.coachId !== coach.id) {
        return res.status(404).json({ message: "Exercise not found" });
      }

      const assignmentInputSchema = z.object({
        clientId: z.string().uuid(),
        dueDate: z.coerce.date().optional(),
        notes: z.string().optional(),
      });

      const validatedData = assignmentInputSchema.parse(req.body);

      const client = await storage.getClientById(validatedData.clientId);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }

      if (client.coachId !== coach.id) {
        return res.status(403).json({ message: "This client is not assigned to you" });
      }

      const assignment = await storage.createExerciseAssignment({
        exerciseId: id,
        clientId: validatedData.clientId,
        coachId: coach.id,
        dueDate: validatedData.dueDate || null,
        notes: validatedData.notes || null,
        status: 'assigned',
      });

      res.json(assignment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Error assigning exercise:", error);
      res.status(500).json({ message: "Failed to assign exercise" });
    }
  });

  app.get('/api/coach/exercise-assignments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can access assignments" });
      }

      const assignments = await storage.getExerciseAssignmentsByCoach(coach.id);
      res.json(assignments);
    } catch (error) {
      console.error("Error fetching assignments:", error);
      res.status(500).json({ message: "Failed to fetch assignments" });
    }
  });

  app.delete('/api/coach/exercise-assignments/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Only coaches can delete assignments" });
      }

      const { id } = req.params;
      const assignments = await storage.getExerciseAssignmentsByCoach(coach.id);
      const assignment = assignments.find(a => a.id === id);

      if (!assignment) {
        return res.status(404).json({ message: "Assignment not found or does not belong to you" });
      }

      await storage.deleteExerciseAssignment(id);
      res.json({ message: "Assignment removed successfully" });
    } catch (error) {
      console.error("Error deleting assignment:", error);
      res.status(500).json({ message: "Failed to delete assignment" });
    }
  });

  app.get('/api/client/exercises', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const client = await storage.getClient(userId);
      
      if (!client || !client.coachId) {
        return res.status(403).json({ message: "Client not found or not assigned to coach" });
      }

      const assignments = await storage.getExerciseAssignments(client.id);
      res.json(assignments);
    } catch (error) {
      console.error("Error fetching client exercises:", error);
      res.status(500).json({ message: "Failed to fetch exercises" });
    }
  });

  app.patch('/api/client/exercises/:id/complete', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const client = await storage.getClient(userId);
      
      if (!client || !client.coachId) {
        return res.status(403).json({ message: "Client not found or not assigned to coach" });
      }

      const { id } = req.params;
      const assignments = await storage.getExerciseAssignments(client.id);
      const existingAssignment = assignments.find(a => a.id === id);

      if (!existingAssignment) {
        return res.status(404).json({ message: "Assignment not found or does not belong to you" });
      }

      if (existingAssignment.status === 'completed') {
        return res.status(400).json({ message: "Exercise already completed" });
      }

      const assignment = await storage.updateExerciseAssignmentStatus(id, 'completed', new Date());
      res.json(assignment);
    } catch (error) {
      console.error("Error completing exercise:", error);
      res.status(500).json({ message: "Failed to complete exercise" });
    }
  });

  app.get('/api/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const messages = await storage.getMessages(userId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/messages', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const messageInputSchema = z.object({
        recipientId: z.string(),
        content: z.string(),
      });
      const validatedData = messageInputSchema.parse(req.body);
      
      let coachId: string;
      let isValidRecipient = false;

      if (user.role === 'coach') {
        const coach = await storage.getCoach(userId);
        if (!coach) {
          return res.status(403).json({ message: "Coach profile not found" });
        }
        coachId = coach.id;

        const recipientClient = await storage.getClient(validatedData.recipientId);
        if (recipientClient && recipientClient.coachId === coachId) {
          isValidRecipient = true;
        }
      } else {
        const client = await storage.getClient(userId);
        if (!client) {
          return res.status(403).json({ message: "Client profile not found" });
        }
        
        if (!client.coachId) {
          return res.status(400).json({ message: "Client must be assigned to a coach to send messages" });
        }
        
        coachId = client.coachId;

        const recipientCoach = await storage.getCoach(validatedData.recipientId);
        if (recipientCoach && recipientCoach.id === coachId) {
          isValidRecipient = true;
        }
      }

      if (!isValidRecipient) {
        return res.status(403).json({ message: "Invalid recipient - not part of your coaching relationship" });
      }

      const message = await storage.createMessage({
        ...validatedData,
        senderId: userId,
        coachId,
      });

      res.json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  app.patch('/api/messages/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const message = await storage.markMessageAsRead(id);
      
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }

      res.json(message);
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({ message: "Failed to mark message as read" });
    }
  });

  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req: any, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.put("/api/attachments", isAuthenticated, async (req: any, res) => {
    if (!req.body.fileURL) {
      return res.status(400).json({ error: "fileURL is required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.fileURL,
        {
          owner: userId,
          visibility: "public",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
        fileName: req.body.fileName,
        fileSize: req.body.fileSize,
        fileType: req.body.fileType,
      });
    } catch (error) {
      console.error("Error setting file ACL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  setupWebSocket(httpServer);
  return httpServer;
}

import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { z } from "zod";
import { insertGoalSchema, insertCheckInSchema } from "@shared/schema";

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

      res.json({
        ...user,
        coach,
        client,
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

  app.post('/api/clients', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const coach = await storage.getCoach(userId);
      
      if (!coach) {
        return res.status(403).json({ message: "Coach profile not found" });
      }

      const { email } = req.body;
      
      const client = await storage.createClient({
        userId: email,
        coachId: coach.id,
        status: 'pending',
      });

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
      const goal = await storage.updateGoal(id, req.body);
      
      if (!goal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      res.json(goal);
    } catch (error) {
      console.error("Error updating goal:", error);
      res.status(500).json({ message: "Failed to update goal" });
    }
  });

  app.post('/api/goals/:id/toggle', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const goal = await storage.toggleGoalComplete(id);
      
      if (!goal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      res.json(goal);
    } catch (error) {
      console.error("Error toggling goal:", error);
      res.status(500).json({ message: "Failed to toggle goal" });
    }
  });

  app.delete('/api/goals/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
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

  const httpServer = createServer(app);
  return httpServer;
}

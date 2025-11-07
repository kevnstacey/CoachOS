import { db } from "./db";
import { 
  users, 
  coaches,
  clients,
  goals,
  checkIns,
  messages,
  aiConversations,
  resources,
  exercises,
  type User,
  type UpsertUser,
  type Coach,
  type InsertCoach,
  type Client,
  type InsertClient,
  type Goal,
  type InsertGoal,
  type CheckIn,
  type InsertCheckIn,
  type Message,
  type InsertMessage,
  type AiConversation,
  type InsertAiConversation,
  type Resource,
  type InsertResource,
  type Exercise,
  type InsertExercise,
} from "@shared/schema";
import { eq, and, or, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserRole(id: string, role: string): Promise<User | undefined>;
  
  getCoach(userId: string): Promise<Coach | undefined>;
  createCoach(coach: InsertCoach): Promise<Coach>;
  
  getClient(userId: string): Promise<Client | undefined>;
  getClientsByCoach(coachId: string): Promise<Client[]>;
  createClient(client: InsertClient): Promise<Client>;
  updateClientStatus(id: string, status: string): Promise<Client | undefined>;
  
  getGoals(clientId: string): Promise<Goal[]>;
  getGoalsByCoach(coachId: string): Promise<Goal[]>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: string, updates: Partial<InsertGoal>): Promise<Goal | undefined>;
  toggleGoalComplete(id: string): Promise<Goal | undefined>;
  deleteGoal(id: string): Promise<void>;
  
  getCheckIns(clientId: string, limit?: number): Promise<CheckIn[]>;
  getCheckInsByCoach(coachId: string, limit?: number): Promise<CheckIn[]>;
  createCheckIn(checkIn: InsertCheckIn): Promise<CheckIn>;
  
  getMessages(userId: string): Promise<Message[]>;
  getConversation(userId1: string, userId2: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: string): Promise<Message | undefined>;
  
  getAiConversation(clientId: string): Promise<AiConversation | undefined>;
  createAiConversation(conversation: InsertAiConversation): Promise<AiConversation>;
  updateAiConversation(id: string, messages: Array<{ role: string; content: string }>): Promise<AiConversation | undefined>;
  
  getResources(coachId: string): Promise<Resource[]>;
  getPublishedResources(coachId: string): Promise<Resource[]>;
  createResource(resource: InsertResource): Promise<Resource>;
  updateResource(id: string, updates: Partial<InsertResource>): Promise<Resource | undefined>;
  deleteResource(id: string): Promise<void>;
  
  getExercises(coachId: string): Promise<Exercise[]>;
  getPublishedExercises(coachId: string): Promise<Exercise[]>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  updateExercise(id: string, updates: Partial<InsertExercise>): Promise<Exercise | undefined>;
  deleteExercise(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserRole(id: string, role: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getCoach(userId: string): Promise<Coach | undefined> {
    const [coach] = await db.select().from(coaches).where(eq(coaches.userId, userId));
    return coach;
  }

  async createCoach(coachData: InsertCoach): Promise<Coach> {
    const [coach] = await db.insert(coaches).values(coachData).returning();
    return coach;
  }

  async getClient(userId: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.userId, userId));
    return client;
  }

  async getClientsByCoach(coachId: string): Promise<Client[]> {
    return await db.select().from(clients).where(eq(clients.coachId, coachId));
  }

  async createClient(clientData: InsertClient): Promise<Client> {
    const [client] = await db.insert(clients).values(clientData).returning();
    return client;
  }

  async updateClientStatus(id: string, status: string): Promise<Client | undefined> {
    const [client] = await db
      .update(clients)
      .set({ status })
      .where(eq(clients.id, id))
      .returning();
    return client;
  }

  async getGoals(clientId: string): Promise<Goal[]> {
    return await db.select().from(goals).where(eq(goals.clientId, clientId)).orderBy(desc(goals.createdAt));
  }

  async getGoalsByCoach(coachId: string): Promise<Goal[]> {
    return await db.select().from(goals).where(eq(goals.coachId, coachId)).orderBy(desc(goals.createdAt));
  }

  async createGoal(goalData: InsertGoal): Promise<Goal> {
    const [goal] = await db.insert(goals).values(goalData).returning();
    return goal;
  }

  async updateGoal(id: string, updates: Partial<InsertGoal>): Promise<Goal | undefined> {
    const [goal] = await db
      .update(goals)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(goals.id, id))
      .returning();
    return goal;
  }

  async toggleGoalComplete(id: string): Promise<Goal | undefined> {
    const [current] = await db.select().from(goals).where(eq(goals.id, id));
    if (!current) return undefined;
    
    const [goal] = await db
      .update(goals)
      .set({ 
        completed: !current.completed, 
        completedAt: !current.completed ? new Date() : null,
        updatedAt: new Date() 
      })
      .where(eq(goals.id, id))
      .returning();
    return goal;
  }

  async deleteGoal(id: string): Promise<void> {
    await db.delete(goals).where(eq(goals.id, id));
  }

  async getCheckIns(clientId: string, limit: number = 30): Promise<CheckIn[]> {
    return await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.clientId, clientId))
      .orderBy(desc(checkIns.createdAt))
      .limit(limit);
  }

  async getCheckInsByCoach(coachId: string, limit: number = 100): Promise<CheckIn[]> {
    return await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.coachId, coachId))
      .orderBy(desc(checkIns.createdAt))
      .limit(limit);
  }

  async createCheckIn(checkInData: InsertCheckIn): Promise<CheckIn> {
    const [checkIn] = await db.insert(checkIns).values(checkInData).returning();
    return checkIn;
  }

  async getMessages(userId: string): Promise<Message[]> {
    const user = await this.getUser(userId);
    if (!user) return [];

    let coachId: string;
    if (user.role === 'coach') {
      const coach = await this.getCoach(userId);
      if (!coach) return [];
      coachId = coach.id;
    } else {
      const client = await this.getClient(userId);
      if (!client) return [];
      coachId = client.coachId;
    }

    return await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.coachId, coachId),
          or(
            eq(messages.senderId, userId),
            eq(messages.recipientId, userId)
          )
        )
      )
      .orderBy(desc(messages.createdAt));
  }

  async getConversation(userId1: string, userId2: string): Promise<Message[]> {
    const user1 = await this.getUser(userId1);
    const user2 = await this.getUser(userId2);
    if (!user1 || !user2) return [];

    let coachId1: string | null = null;
    let coachId2: string | null = null;

    if (user1.role === 'coach') {
      const coach = await this.getCoach(userId1);
      coachId1 = coach?.id || null;
    } else {
      const client = await this.getClient(userId1);
      coachId1 = client?.coachId || null;
    }

    if (user2.role === 'coach') {
      const coach = await this.getCoach(userId2);
      coachId2 = coach?.id || null;
    } else {
      const client = await this.getClient(userId2);
      coachId2 = client?.coachId || null;
    }

    if (!coachId1 || !coachId2 || coachId1 !== coachId2) {
      return [];
    }

    return await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.coachId, coachId1),
          or(
            and(
              eq(messages.senderId, userId1),
              eq(messages.recipientId, userId2)
            ),
            and(
              eq(messages.senderId, userId2),
              eq(messages.recipientId, userId1)
            )
          )
        )
      )
      .orderBy(desc(messages.createdAt));
  }

  async createMessage(messageData: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(messageData).returning();
    return message;
  }

  async markMessageAsRead(id: string): Promise<Message | undefined> {
    const [message] = await db
      .update(messages)
      .set({ read: true })
      .where(eq(messages.id, id))
      .returning();
    return message;
  }

  async getAiConversation(clientId: string): Promise<AiConversation | undefined> {
    const [conversation] = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.clientId, clientId))
      .orderBy(desc(aiConversations.updatedAt))
      .limit(1);
    return conversation;
  }

  async createAiConversation(conversationData: InsertAiConversation): Promise<AiConversation> {
    const [conversation] = await db.insert(aiConversations).values({
      ...conversationData,
      messages: conversationData.messages as any,
    }).returning();
    return conversation;
  }

  async updateAiConversation(id: string, messageList: Array<{ role: string; content: string }>): Promise<AiConversation | undefined> {
    const [conversation] = await db
      .update(aiConversations)
      .set({ messages: messageList as any, updatedAt: new Date() })
      .where(eq(aiConversations.id, id))
      .returning();
    return conversation;
  }

  async getResources(coachId: string): Promise<Resource[]> {
    return await db.select().from(resources).where(eq(resources.coachId, coachId)).orderBy(desc(resources.createdAt));
  }

  async getPublishedResources(coachId: string): Promise<Resource[]> {
    return await db
      .select()
      .from(resources)
      .where(and(eq(resources.coachId, coachId), eq(resources.isPublished, true)))
      .orderBy(desc(resources.createdAt));
  }

  async createResource(resourceData: InsertResource): Promise<Resource> {
    const [resource] = await db.insert(resources).values(resourceData).returning();
    return resource;
  }

  async updateResource(id: string, updates: Partial<InsertResource>): Promise<Resource | undefined> {
    const [resource] = await db
      .update(resources)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(resources.id, id))
      .returning();
    return resource;
  }

  async deleteResource(id: string): Promise<void> {
    await db.delete(resources).where(eq(resources.id, id));
  }

  async getExercises(coachId: string): Promise<Exercise[]> {
    return await db.select().from(exercises).where(eq(exercises.coachId, coachId)).orderBy(desc(exercises.createdAt));
  }

  async getPublishedExercises(coachId: string): Promise<Exercise[]> {
    return await db
      .select()
      .from(exercises)
      .where(and(eq(exercises.coachId, coachId), eq(exercises.isPublished, true)))
      .orderBy(desc(exercises.createdAt));
  }

  async createExercise(exerciseData: InsertExercise): Promise<Exercise> {
    const [exercise] = await db.insert(exercises).values(exerciseData).returning();
    return exercise;
  }

  async updateExercise(id: string, updates: Partial<InsertExercise>): Promise<Exercise | undefined> {
    const [exercise] = await db
      .update(exercises)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(exercises.id, id))
      .returning();
    return exercise;
  }

  async deleteExercise(id: string): Promise<void> {
    await db.delete(exercises).where(eq(exercises.id, id));
  }
}

export const storage = new DatabaseStorage();

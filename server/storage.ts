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
  resourceEngagement,
  exercises,
  exerciseAssignments,
  invitations,
  strategySessions,
  coachAiSettings,
  clientAiOverrides,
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
  type ResourceEngagement,
  type InsertResourceEngagement,
  type Exercise,
  type InsertExercise,
  type ExerciseAssignment,
  type InsertExerciseAssignment,
  type Invitation,
  type InsertInvitation,
  type StrategySession,
  type InsertStrategySession,
  type CoachAiSettings,
  type InsertCoachAiSettings,
  type ClientAiOverrides,
  type InsertClientAiOverrides,
} from "@shared/schema";
import { eq, and, or, desc, asc, count, sql, lte } from "drizzle-orm";

export interface ClientWithMetrics {
  id: string;
  userId: string;
  coachId: string | null;
  status: string;
  onboardedAt: Date | null;
  createdAt: Date;
  user: {
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    profileImageUrl: string | null;
  };
  metrics: {
    goalsCount: number;
    activeGoalsCount: number;
    checkInsCount: number;
    lastCheckInDate: Date | null;
    lastActivityDate: Date | null;
  };
}

export interface ClientTimeline {
  checkIns: CheckIn[];
  goals: Goal[];
  messages: Message[];
}

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserRole(id: string, role: string): Promise<User | undefined>;
  updateUser(id: string, updates: Partial<{
    firstName: string;
    lastName: string;
    phoneNumber: string;
    bio: string;
  }>): Promise<User | undefined>;
  
  getCoach(userId: string): Promise<Coach | undefined>;
  createCoach(coach: InsertCoach): Promise<Coach>;
  
  getClient(userId: string): Promise<Client | undefined>;
  getClientById(clientId: string): Promise<Client | undefined>;
  getClientsByCoach(coachId: string): Promise<Client[]>;
  getClientsWithMetrics(coachId: string): Promise<ClientWithMetrics[]>;
  getClientTimeline(clientId: string, coachId?: string): Promise<ClientTimeline>;
  getClientOverview(userId: string): Promise<{
    activeGoalsCount: number;
    completedGoalsCount: number;
    totalCheckIns: number;
    checkInStreak: number;
    unreadMessagesCount: number;
  }>;
  createClient(client: InsertClient): Promise<Client>;
  updateClientStatus(id: string, status: string): Promise<Client | undefined>;
  
  getGoals(clientId: string): Promise<Goal[]>;
  getGoalsByCoach(coachId: string): Promise<Goal[]>;
  getGoalById(goalId: string): Promise<Goal | undefined>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: string, updates: Partial<InsertGoal>): Promise<Goal | undefined>;
  toggleGoalComplete(id: string): Promise<Goal | undefined>;
  deleteGoal(id: string): Promise<void>;
  
  getCheckIns(clientId: string, limit?: number): Promise<CheckIn[]>;
  getCheckInsByCoach(coachId: string, limit?: number): Promise<CheckIn[]>;
  createCheckIn(checkIn: InsertCheckIn): Promise<CheckIn>;
  
  getMessages(userId: string): Promise<Message[]>;
  getConversation(userId1: string, userId2: string): Promise<Message[]>;
  getConversationMessages(conversationId: string): Promise<Message[]>;
  getCoachConversations(coachId: string): Promise<Array<{
    conversationId: string;
    clientId: string;
    clientUserId: string;
    clientName: string;
    clientEmail: string;
    lastMessage: string;
    lastMessageTime: Date;
    unreadCount: number;
  }>>;
  getClientConversations(clientUserId: string): Promise<Array<{
    conversationId: string;
    coachId: string;
    coachUserId: string;
    coachName: string;
    coachEmail: string;
    lastMessage: string;
    lastMessageTime: Date;
    unreadCount: number;
  }>>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: string): Promise<Message | undefined>;
  markConversationAsRead(conversationId: string, userId: string): Promise<void>;
  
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
  getExerciseById(id: string): Promise<Exercise | undefined>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  updateExercise(id: string, updates: Partial<InsertExercise>): Promise<Exercise | undefined>;
  deleteExercise(id: string): Promise<void>;
  
  getExerciseAssignments(clientId: string): Promise<Array<ExerciseAssignment & { exercise: Exercise }>>;
  getExerciseAssignmentsByCoach(coachId: string): Promise<Array<ExerciseAssignment & { exercise: Exercise; client: Client & { user: User } }>>;
  createExerciseAssignment(assignment: InsertExerciseAssignment): Promise<ExerciseAssignment>;
  updateExerciseAssignmentStatus(id: string, status: string, completedAt?: Date): Promise<ExerciseAssignment | undefined>;
  deleteExerciseAssignment(id: string): Promise<void>;
  
  createInvitation(invitation: InsertInvitation): Promise<Invitation>;
  getInvitationsByCoach(coachId: string): Promise<Invitation[]>;
  getInvitationById(id: string): Promise<Invitation | undefined>;
  getInvitationByCode(invitationCode: string): Promise<Invitation | undefined>;
  updateInvitationStatus(id: string, status: string, acceptedAt?: Date): Promise<Invitation | undefined>;
  revokeInvitation(id: string): Promise<Invitation | undefined>;
  
  getStrategySessions(coachId: string): Promise<StrategySession[]>;
  getStrategySessionsByClient(clientId: string): Promise<StrategySession[]>;
  getStrategySessionById(id: string): Promise<StrategySession | undefined>;
  createStrategySession(session: InsertStrategySession): Promise<StrategySession>;
  updateStrategySession(id: string, updates: Partial<InsertStrategySession>): Promise<StrategySession | undefined>;
  updateStrategySessionStatus(id: string, status: string, completedAt?: Date): Promise<StrategySession | undefined>;
  deleteStrategySession(id: string): Promise<void>;
  
  getCoachAiSettings(coachId: string): Promise<CoachAiSettings | undefined>;
  upsertCoachAiSettings(settings: InsertCoachAiSettings): Promise<CoachAiSettings>;
  updateCoachAiSettings(coachId: string, updates: Partial<InsertCoachAiSettings>): Promise<CoachAiSettings | undefined>;
  
  getClientAiOverrides(clientId: string): Promise<ClientAiOverrides | undefined>;
  upsertClientAiOverrides(overrides: InsertClientAiOverrides): Promise<ClientAiOverrides>;
  updateClientAiOverrides(clientId: string, updates: Partial<InsertClientAiOverrides>): Promise<ClientAiOverrides | undefined>;
  deleteClientAiOverrides(clientId: string): Promise<void>;
  
  calculateCheckInStreak(clientId: string): Promise<number>;
  getPracticeAnalytics(coachId: string): Promise<{
    totalClients: number;
    totalCheckIns: number;
    goalCompletionRate: number;
    clientEngagement: Array<{ clientId: string; clientName: string; checkInCount: number }>;
    moodDistribution: { good: number; okay: number; low: number };
  }>;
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

  async updateUser(id: string, updates: Partial<{
    firstName: string;
    lastName: string;
    phoneNumber: string;
    bio: string;
  }>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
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

  async getClientById(clientId: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, clientId));
    return client;
  }

  async getClientsByCoach(coachId: string): Promise<Client[]> {
    return await db.select().from(clients).where(eq(clients.coachId, coachId));
  }

  async getClientsWithMetrics(coachId: string): Promise<ClientWithMetrics[]> {
    const clientsList = await db
      .select()
      .from(clients)
      .leftJoin(users, eq(clients.userId, users.id))
      .where(eq(clients.coachId, coachId));

    const clientsWithMetrics: ClientWithMetrics[] = await Promise.all(
      clientsList.map(async ({ clients: client, users: user }) => {
        const allGoals = await db
          .select()
          .from(goals)
          .where(eq(goals.clientId, client.id));
        
        const checkInsList = await db
          .select()
          .from(checkIns)
          .where(eq(checkIns.clientId, client.id))
          .orderBy(desc(checkIns.createdAt))
          .limit(1);
        
        const goalsCount = allGoals.length;
        const activeGoalsCount = allGoals.filter(g => !g.completed).length;
        const checkInsCount = await db
          .select()
          .from(checkIns)
          .where(eq(checkIns.clientId, client.id))
          .then(rows => rows.length);

        const lastCheckIn = checkInsList[0];
        const lastCheckInDate = lastCheckIn?.createdAt || null;

        const latestGoal = allGoals[0];
        const latestCheckIn = checkInsList[0];
        const lastActivityDate = latestGoal && latestCheckIn
          ? new Date(Math.max(latestGoal.createdAt.getTime(), latestCheckIn.createdAt.getTime()))
          : latestGoal
          ? latestGoal.createdAt
          : latestCheckIn
          ? latestCheckIn.createdAt
          : client.createdAt;

        return {
          id: client.id,
          userId: client.userId,
          coachId: client.coachId,
          status: client.status,
          onboardedAt: client.onboardedAt,
          createdAt: client.createdAt,
          user: {
            firstName: user?.firstName || null,
            lastName: user?.lastName || null,
            email: user?.email || null,
            profileImageUrl: user?.profileImageUrl || null,
          },
          metrics: {
            goalsCount,
            activeGoalsCount,
            checkInsCount,
            lastCheckInDate,
            lastActivityDate,
          },
        };
      })
    );

    return clientsWithMetrics.sort(
      (a, b) => (b.metrics.lastActivityDate?.getTime() || 0) - (a.metrics.lastActivityDate?.getTime() || 0)
    );
  }

  async getClientTimeline(clientId: string, coachId?: string): Promise<ClientTimeline> {
    const client = await db.select().from(clients).where(eq(clients.id, clientId)).then(r => r[0]);
    
    if (!client) {
      return {
        checkIns: [],
        goals: [],
        messages: [],
      };
    }

    const [clientGoals, clientCheckIns, clientMessages] = await Promise.all([
      db.select().from(goals).where(eq(goals.clientId, clientId)).orderBy(desc(goals.createdAt)),
      db.select().from(checkIns).where(eq(checkIns.clientId, clientId)).orderBy(desc(checkIns.createdAt)).limit(30),
      db.select().from(messages).where(
        and(
          or(
            eq(messages.senderId, client.userId),
            eq(messages.recipientId, client.userId)
          ),
          coachId ? eq(messages.coachId, coachId) : undefined
        )
      ).orderBy(desc(messages.createdAt)).limit(50),
    ]);

    return {
      checkIns: clientCheckIns,
      goals: clientGoals,
      messages: clientMessages,
    };
  }

  async getClientOverview(userId: string): Promise<{
    activeGoalsCount: number;
    completedGoalsCount: number;
    totalCheckIns: number;
    checkInStreak: number;
    unreadMessagesCount: number;
  }> {
    const client = await this.getClient(userId);
    
    if (!client) {
      return {
        activeGoalsCount: 0,
        completedGoalsCount: 0,
        totalCheckIns: 0,
        checkInStreak: 0,
        unreadMessagesCount: 0,
      };
    }

    const [clientGoals, clientCheckIns, clientMessages] = await Promise.all([
      db.select().from(goals).where(eq(goals.clientId, client.id)),
      db.select().from(checkIns).where(eq(checkIns.clientId, client.id)).orderBy(desc(checkIns.createdAt)),
      db.select().from(messages).where(
        and(
          eq(messages.recipientId, userId),
          eq(messages.read, false)
        )
      ),
    ]);

    const activeGoalsCount = clientGoals.filter(g => !g.completed).length;
    const completedGoalsCount = clientGoals.filter(g => g.completed).length;
    const totalCheckIns = clientCheckIns.length;
    const unreadMessagesCount = clientMessages.length;

    let checkInStreak = 0;
    if (clientCheckIns.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      let currentDate = new Date(today);
      let streakBroken = false;

      for (const checkIn of clientCheckIns) {
        const checkInDate = new Date(checkIn.createdAt);
        checkInDate.setHours(0, 0, 0, 0);
        
        const diffDays = Math.floor((currentDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0 || (checkInStreak === 0 && diffDays === 1)) {
          checkInStreak++;
          currentDate = new Date(checkInDate);
          currentDate.setDate(currentDate.getDate() - 1);
        } else if (diffDays === 1) {
          checkInStreak++;
          currentDate = new Date(checkInDate);
          currentDate.setDate(currentDate.getDate() - 1);
        } else {
          streakBroken = true;
          break;
        }
      }
    }

    return {
      activeGoalsCount,
      completedGoalsCount,
      totalCheckIns,
      checkInStreak,
      unreadMessagesCount,
    };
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

  async getGoalById(goalId: string): Promise<Goal | undefined> {
    const [goal] = await db.select().from(goals).where(eq(goals.id, goalId));
    return goal;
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
      if (!client || !client.coachId) return [];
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

  async getConversationMessages(conversationId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt));
  }

  async getCoachConversations(coachId: string): Promise<Array<{
    conversationId: string;
    clientId: string;
    clientUserId: string;
    clientName: string;
    clientEmail: string;
    lastMessage: string;
    lastMessageTime: Date;
    unreadCount: number;
  }>> {
    const coachClients = await this.getClientsByCoach(coachId);
    const coach = await db.select().from(coaches).where(eq(coaches.id, coachId)).then(r => r[0]);
    if (!coach) return [];
    
    const conversations = await Promise.all(
      coachClients.map(async (client) => {
        const clientUser = await this.getUser(client.userId);
        if (!clientUser) return null;

        const conversationId = this.generateConversationId(coach.userId, client.userId);
        
        const conversationMessages = await db
          .select()
          .from(messages)
          .where(eq(messages.conversationId, conversationId))
          .orderBy(desc(messages.createdAt))
          .limit(1);

        const lastMsg = conversationMessages[0];
        if (!lastMsg) return null;

        const unreadMessages = await db
          .select()
          .from(messages)
          .where(
            and(
              eq(messages.conversationId, conversationId),
              eq(messages.read, false),
              eq(messages.senderId, client.userId)
            )
          );

        const clientName = `${clientUser.firstName || ''} ${clientUser.lastName || ''}`.trim() || clientUser.email || 'Unknown';

        return {
          conversationId,
          clientId: client.id,
          clientUserId: client.userId,
          clientName,
          clientEmail: clientUser.email || '',
          lastMessage: lastMsg.content,
          lastMessageTime: lastMsg.createdAt,
          unreadCount: unreadMessages.length,
        };
      })
    );

    return conversations
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .sort((a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime());
  }

  async getClientConversations(clientUserId: string): Promise<Array<{
    conversationId: string;
    coachId: string;
    coachUserId: string;
    coachName: string;
    coachEmail: string;
    lastMessage: string;
    lastMessageTime: Date;
    unreadCount: number;
  }>> {
    const client = await this.getClient(clientUserId);
    if (!client || !client.coachId) return [];
    
    const coach = await db.select().from(coaches).where(eq(coaches.id, client.coachId)).then(r => r[0]);
    if (!coach) return [];
    
    const coachUser = await this.getUser(coach.userId);
    if (!coachUser) return [];

    const conversationId = this.generateConversationId(clientUserId, coach.userId);
    
    const conversationMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt))
      .limit(1);

    const lastMsg = conversationMessages[0];
    if (!lastMsg) return [];

    const unreadMessages = await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.read, false),
          eq(messages.senderId, coach.userId)
        )
      );

    const coachName = `${coachUser.firstName || ''} ${coachUser.lastName || ''}`.trim() || coachUser.email || 'Coach';

    return [{
      conversationId,
      coachId: coach.id,
      coachUserId: coach.userId,
      coachName,
      coachEmail: coachUser.email || '',
      lastMessage: lastMsg.content,
      lastMessageTime: lastMsg.createdAt,
      unreadCount: unreadMessages.length,
    }];
  }

  generateConversationId(userId1: string, userId2: string): string {
    const [id1, id2] = [userId1, userId2].sort();
    return `${id1}_${id2}`;
  }

  async createMessage(messageData: InsertMessage): Promise<Message> {
    const conversationId = this.generateConversationId(messageData.senderId, messageData.recipientId);
    const [message] = await db.insert(messages).values({
      ...messageData,
      conversationId,
    }).returning();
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

  async markConversationAsRead(conversationId: string, userId: string): Promise<void> {
    await db
      .update(messages)
      .set({ read: true })
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.recipientId, userId),
          eq(messages.read, false)
        )
      );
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

  async getClientResourcesWithEngagement(clientId: string): Promise<Array<Resource & { engagement: ResourceEngagement | null }>> {
    const assignedResources = await db
      .select({
        resource: resources,
        engagement: resourceEngagement,
      })
      .from(resourceEngagement)
      .leftJoin(resources, eq(resourceEngagement.resourceId, resources.id))
      .where(eq(resourceEngagement.clientId, clientId))
      .orderBy(desc(resourceEngagement.assignedAt));

    return assignedResources.map(row => ({
      ...row.resource!,
      engagement: row.engagement,
    }));
  }

  async assignResourceToClient(resourceId: string, clientId: string, coachId: string): Promise<ResourceEngagement> {
    const [engagement] = await db
      .insert(resourceEngagement)
      .values({ resourceId, clientId, coachId })
      .returning();
    return engagement;
  }

  async markResourceViewed(resourceId: string, clientId: string): Promise<ResourceEngagement | undefined> {
    const [engagement] = await db
      .update(resourceEngagement)
      .set({ viewedAt: new Date() })
      .where(and(
        eq(resourceEngagement.resourceId, resourceId),
        eq(resourceEngagement.clientId, clientId)
      ))
      .returning();
    return engagement;
  }

  async markResourceCompleted(resourceId: string, clientId: string): Promise<ResourceEngagement | undefined> {
    const [engagement] = await db
      .update(resourceEngagement)
      .set({ completedAt: new Date() })
      .where(and(
        eq(resourceEngagement.resourceId, resourceId),
        eq(resourceEngagement.clientId, clientId)
      ))
      .returning();
    return engagement;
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

  async getExerciseById(id: string): Promise<Exercise | undefined> {
    const [exercise] = await db.select().from(exercises).where(eq(exercises.id, id));
    return exercise;
  }

  async getExerciseAssignments(clientId: string): Promise<Array<ExerciseAssignment & { exercise: Exercise }>> {
    const assignments = await db
      .select()
      .from(exerciseAssignments)
      .leftJoin(exercises, eq(exerciseAssignments.exerciseId, exercises.id))
      .where(eq(exerciseAssignments.clientId, clientId))
      .orderBy(desc(exerciseAssignments.assignedAt));

    return assignments.map((row) => ({
      ...row.exercise_assignments,
      exercise: row.exercises!,
    }));
  }

  async getExerciseAssignmentsByCoach(coachId: string): Promise<Array<ExerciseAssignment & { exercise: Exercise; client: Client & { user: User } }>> {
    const assignments = await db
      .select()
      .from(exerciseAssignments)
      .leftJoin(exercises, eq(exerciseAssignments.exerciseId, exercises.id))
      .leftJoin(clients, eq(exerciseAssignments.clientId, clients.id))
      .leftJoin(users, eq(clients.userId, users.id))
      .where(eq(exerciseAssignments.coachId, coachId))
      .orderBy(desc(exerciseAssignments.assignedAt));

    return assignments.map((row) => ({
      ...row.exercise_assignments,
      exercise: row.exercises!,
      client: {
        ...row.clients!,
        user: row.users!,
      },
    }));
  }

  async createExerciseAssignment(assignmentData: InsertExerciseAssignment): Promise<ExerciseAssignment> {
    const [assignment] = await db.insert(exerciseAssignments).values(assignmentData).returning();
    return assignment;
  }

  async updateExerciseAssignmentStatus(id: string, status: string, completedAt?: Date): Promise<ExerciseAssignment | undefined> {
    const [updated] = await db
      .update(exerciseAssignments)
      .set({ status, completedAt: completedAt || null })
      .where(eq(exerciseAssignments.id, id))
      .returning();
    return updated;
  }

  async deleteExerciseAssignment(id: string): Promise<void> {
    await db.delete(exerciseAssignments).where(eq(exerciseAssignments.id, id));
  }
  
  async createInvitation(invitation: InsertInvitation): Promise<Invitation> {
    const [newInvitation] = await db.insert(invitations).values(invitation).returning();
    return newInvitation;
  }
  
  async getInvitationsByCoach(coachId: string): Promise<Invitation[]> {
    return await db.select().from(invitations).where(eq(invitations.coachId, coachId)).orderBy(desc(invitations.createdAt));
  }
  
  async getInvitationById(id: string): Promise<Invitation | undefined> {
    const [invitation] = await db.select().from(invitations).where(eq(invitations.id, id));
    return invitation;
  }
  
  async getInvitationByCode(invitationCode: string): Promise<Invitation | undefined> {
    const [invitation] = await db.select().from(invitations).where(eq(invitations.invitationCode, invitationCode));
    return invitation;
  }
  
  async updateInvitationStatus(id: string, status: string, acceptedAt?: Date): Promise<Invitation | undefined> {
    const [updated] = await db
      .update(invitations)
      .set({ status, acceptedAt: acceptedAt || null })
      .where(eq(invitations.id, id))
      .returning();
    return updated;
  }
  
  async revokeInvitation(id: string): Promise<Invitation | undefined> {
    const [revoked] = await db
      .update(invitations)
      .set({ status: 'revoked', revokedAt: new Date() })
      .where(eq(invitations.id, id))
      .returning();
    return revoked;
  }
  
  async getStrategySessions(coachId: string): Promise<StrategySession[]> {
    return await db
      .select()
      .from(strategySessions)
      .where(eq(strategySessions.coachId, coachId))
      .orderBy(desc(strategySessions.scheduledAt));
  }
  
  async getStrategySessionsByClient(clientId: string): Promise<StrategySession[]> {
    return await db
      .select()
      .from(strategySessions)
      .where(eq(strategySessions.clientId, clientId))
      .orderBy(desc(strategySessions.scheduledAt));
  }
  
  async getStrategySessionById(id: string): Promise<StrategySession | undefined> {
    const [session] = await db
      .select()
      .from(strategySessions)
      .where(eq(strategySessions.id, id));
    return session;
  }
  
  async createStrategySession(sessionData: InsertStrategySession): Promise<StrategySession> {
    const [session] = await db.insert(strategySessions).values(sessionData).returning();
    return session;
  }
  
  async updateStrategySession(id: string, updates: Partial<InsertStrategySession>): Promise<StrategySession | undefined> {
    const [updated] = await db
      .update(strategySessions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(strategySessions.id, id))
      .returning();
    return updated;
  }
  
  async updateStrategySessionStatus(id: string, status: string, completedAt?: Date): Promise<StrategySession | undefined> {
    const [updated] = await db
      .update(strategySessions)
      .set({ status, completedAt: completedAt || null, updatedAt: new Date() })
      .where(eq(strategySessions.id, id))
      .returning();
    return updated;
  }
  
  async deleteStrategySession(id: string): Promise<void> {
    await db.delete(strategySessions).where(eq(strategySessions.id, id));
  }
  
  async getCoachAiSettings(coachId: string): Promise<CoachAiSettings | undefined> {
    const [settings] = await db
      .select()
      .from(coachAiSettings)
      .where(eq(coachAiSettings.coachId, coachId));
    return settings;
  }
  
  async upsertCoachAiSettings(settingsData: InsertCoachAiSettings): Promise<CoachAiSettings> {
    const [settings] = await db
      .insert(coachAiSettings)
      .values(settingsData)
      .onConflictDoUpdate({
        target: coachAiSettings.coachId,
        set: {
          globalPrompt: settingsData.globalPrompt,
          methodology: settingsData.methodology,
          settings: settingsData.settings,
          updatedAt: new Date(),
        },
      })
      .returning();
    return settings;
  }
  
  async updateCoachAiSettings(coachId: string, updates: Partial<InsertCoachAiSettings>): Promise<CoachAiSettings | undefined> {
    const [updated] = await db
      .update(coachAiSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(coachAiSettings.coachId, coachId))
      .returning();
    return updated;
  }
  
  async getClientAiOverrides(clientId: string): Promise<ClientAiOverrides | undefined> {
    const [overrides] = await db
      .select()
      .from(clientAiOverrides)
      .where(eq(clientAiOverrides.clientId, clientId));
    return overrides;
  }
  
  async upsertClientAiOverrides(overridesData: InsertClientAiOverrides): Promise<ClientAiOverrides> {
    const [overrides] = await db
      .insert(clientAiOverrides)
      .values(overridesData)
      .onConflictDoUpdate({
        target: clientAiOverrides.clientId,
        set: {
          context: overridesData.context,
          topicsToPromote: overridesData.topicsToPromote,
          topicsToAvoid: overridesData.topicsToAvoid,
          customInstructions: overridesData.customInstructions,
          updatedAt: new Date(),
        },
      })
      .returning();
    return overrides;
  }
  
  async updateClientAiOverrides(clientId: string, updates: Partial<InsertClientAiOverrides>): Promise<ClientAiOverrides | undefined> {
    const [updated] = await db
      .update(clientAiOverrides)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(clientAiOverrides.clientId, clientId))
      .returning();
    return updated;
  }
  
  async deleteClientAiOverrides(clientId: string): Promise<void> {
    await db.delete(clientAiOverrides).where(eq(clientAiOverrides.clientId, clientId));
  }
  
  async calculateCheckInStreak(clientId: string): Promise<number> {
    const now = new Date();
    
    const allCheckIns = await db
      .select({ createdAt: checkIns.createdAt })
      .from(checkIns)
      .where(and(
        eq(checkIns.clientId, clientId),
        lte(checkIns.createdAt, now)
      ))
      .orderBy(desc(checkIns.createdAt));
    
    if (allCheckIns.length === 0) return 0;
    
    const checkInDaysSinceEpoch = new Set(
      allCheckIns.map(ci => {
        const d = new Date(ci.createdAt);
        return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000);
      })
    );
    
    const nowUtc = new Date();
    const todayDayNumber = Math.floor(Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()) / 86400000);
    const yesterdayDayNumber = todayDayNumber - 1;
    
    const hasCheckInToday = checkInDaysSinceEpoch.has(todayDayNumber);
    const hasCheckInYesterday = checkInDaysSinceEpoch.has(yesterdayDayNumber);
    
    if (!hasCheckInToday && !hasCheckInYesterday) {
      return 0;
    }
    
    let streak = 0;
    let currentDayNumber = hasCheckInToday ? todayDayNumber : yesterdayDayNumber;
    
    while (checkInDaysSinceEpoch.has(currentDayNumber)) {
      streak++;
      currentDayNumber--;
    }
    
    return streak;
  }
  
  async getPracticeAnalytics(coachId: string): Promise<{
    totalClients: number;
    totalCheckIns: number;
    goalCompletionRate: number;
    clientEngagement: Array<{ clientId: string; clientName: string; checkInCount: number }>;
    moodDistribution: { good: number; okay: number; low: number };
  }> {
    const [clientCount] = await db
      .select({ count: count() })
      .from(clients)
      .where(eq(clients.coachId, coachId));
    
    const totalClients = Number(clientCount?.count ?? 0);
    
    const [checkInCount] = await db
      .select({ count: count() })
      .from(checkIns)
      .where(eq(checkIns.coachId, coachId));
    
    const totalCheckIns = Number(checkInCount?.count ?? 0);
    
    const moodStats = await db
      .select({
        mood: checkIns.mood,
        count: count(),
      })
      .from(checkIns)
      .where(eq(checkIns.coachId, coachId))
      .groupBy(checkIns.mood);
    
    const moodDistribution = moodStats.reduce(
      (acc, stat) => {
        const moodValue = stat.mood;
        const moodCount = Number(stat.count ?? 0);
        if (moodValue >= 7) acc.good += moodCount;
        else if (moodValue >= 4) acc.okay += moodCount;
        else acc.low += moodCount;
        return acc;
      },
      { good: 0, okay: 0, low: 0 }
    );
    
    const goalStats = await db
      .select({
        total: count(),
        completed: sql<string>`COUNT(CASE WHEN ${goals.completed} = true THEN 1 END)`,
      })
      .from(goals)
      .where(eq(goals.coachId, coachId));
    
    const totalGoals = Number(goalStats[0]?.total ?? 0);
    const completedGoals = Number(goalStats[0]?.completed ?? 0);
    const goalCompletionRate = totalGoals > 0 ? (completedGoals / totalGoals) * 100 : 0;
    
    const engagementData = await db
      .select({
        clientId: clients.id,
        userId: clients.userId,
        firstName: users.firstName,
        lastName: users.lastName,
        checkInCount: count(checkIns.id),
      })
      .from(clients)
      .innerJoin(users, eq(clients.userId, users.id))
      .leftJoin(checkIns, and(
        eq(checkIns.clientId, clients.id),
        eq(checkIns.coachId, coachId)
      ))
      .where(eq(clients.coachId, coachId))
      .groupBy(clients.id, clients.userId, users.firstName, users.lastName);
    
    const clientEngagement = engagementData.map(row => ({
      clientId: row.clientId,
      clientName: `${row.firstName || ''} ${row.lastName || ''}`.trim() || 'Unknown',
      checkInCount: Number(row.checkInCount ?? 0),
    }));
    
    return {
      totalClients,
      totalCheckIns,
      goalCompletionRate,
      clientEngagement,
      moodDistribution,
    };
  }
}

export const storage = new DatabaseStorage();

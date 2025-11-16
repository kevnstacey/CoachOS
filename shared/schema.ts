import { pgTable, text, integer, timestamp, boolean, jsonb, uuid, varchar, index, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sql } from "drizzle-orm";

export const goalTimeframeEnum = pgEnum('goal_timeframe', ['today', 'week', 'month', 'unscheduled']);

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  phoneNumber: varchar("phone_number"),
  bio: text("bio"),
  role: varchar("role", { length: 50 }).default('client'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const coaches = pgTable("coaches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  businessName: varchar("business_name", { length: 255 }),
  specialization: varchar("specialization", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  coachId: uuid("coach_id").references(() => coaches.id),
  status: varchar("status", { length: 50 }).notNull().default('pending'),
  onboardedAt: timestamp("onboarded_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  coachId: uuid("coach_id").references(() => coaches.id),
  title: text("title").notNull(),
  description: text("description"),
  priority: varchar("priority", { length: 50 }).default('medium'),
  progress: integer("progress").default(0).notNull(),
  dueDate: timestamp("due_date"),
  timeframe: goalTimeframeEnum("timeframe").default('unscheduled').notNull(),
  completed: boolean("completed").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const checkIns = pgTable("check_ins", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  coachId: uuid("coach_id").references(() => coaches.id),
  mood: integer("mood").notNull(),
  energy: integer("energy").notNull(),
  focus: integer("focus").notNull(),
  progressNotes: text("progress_notes"),
  challenges: text("challenges"),
  gratitude: text("gratitude"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: varchar("conversation_id").notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),
  recipientId: varchar("recipient_id").references(() => users.id).notNull(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  content: text("content").notNull(),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  conversationIdx: index("messages_conversation_idx").on(table.conversationId),
  coachIdx: index("messages_coach_idx").on(table.coachId),
  readIdx: index("messages_read_idx").on(table.read),
  createdAtIdx: index("messages_created_at_idx").on(table.createdAt),
}));

export const aiConversations = pgTable("ai_conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  messages: jsonb("messages").notNull().$type<Array<{ role: string; content: string }>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const resources = pgTable("resources", {
  id: uuid("id").primaryKey().defaultRandom(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  content: text("content").notNull(),
  category: varchar("category", { length: 100 }),
  tags: text("tags").array(),
  attachments: jsonb("attachments").$type<Array<{ fileName: string; fileUrl: string; fileSize?: number; fileType?: string }>>(),
  externalUrl: text("external_url"),
  isPublished: boolean("is_published").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const resourceEngagement = pgTable("resource_engagement", {
  id: uuid("id").primaryKey().defaultRandom(),
  resourceId: uuid("resource_id").references(() => resources.id).notNull(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  viewedAt: timestamp("viewed_at"),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  resourceClientIdx: index("resource_engagement_resource_client_idx").on(table.resourceId, table.clientId),
  clientIdx: index("resource_engagement_client_idx").on(table.clientId),
}));

export const exercises = pgTable("exercises", {
  id: uuid("id").primaryKey().defaultRandom(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  instructions: text("instructions").notNull(),
  category: varchar("category", { length: 100 }),
  difficulty: varchar("difficulty", { length: 50 }).notNull().default('beginner'),
  videoUrl: text("video_url"),
  attachments: jsonb("attachments").$type<Array<{ fileName: string; fileUrl: string; fileSize?: number; fileType?: string }>>(),
  isPublished: boolean("is_published").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const exerciseAssignments = pgTable("exercise_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  exerciseId: uuid("exercise_id").references(() => exercises.id).notNull(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  dueDate: timestamp("due_date"),
  status: varchar("status", { length: 50 }).notNull().default('assigned'),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
}, (table) => ({
  exerciseClientIdx: index("exercise_assignments_exercise_client_idx").on(table.exerciseId, table.clientId),
  clientIdx: index("exercise_assignments_client_idx").on(table.clientId),
  coachIdx: index("exercise_assignments_coach_idx").on(table.coachId),
}));

export const invitations = pgTable("invitations", {
  id: uuid("id").primaryKey().defaultRandom(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  invitationCode: varchar("invitation_code", { length: 100 }).notNull().unique(),
  status: varchar("status", { length: 50 }).notNull().default('pending'),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  revokedAt: timestamp("revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  codeIdx: index("invitations_code_idx").on(table.invitationCode),
  coachIdx: index("invitations_coach_idx").on(table.coachId),
  emailIdx: index("invitations_email_idx").on(table.email),
}));

export const strategySessions = pgTable("strategy_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  duration: integer("duration").notNull().default(60),
  status: varchar("status", { length: 50 }).notNull().default('scheduled'),
  notes: text("notes"),
  outcomes: text("outcomes"),
  actionItems: jsonb("action_items").$type<Array<{ id: string; description: string; completed: boolean; dueDate?: string }>>(),
  aiAnalysis: jsonb("ai_analysis").$type<{
    summary?: string;
    keyInsights?: string[];
    followUpActions?: string[];
    emotionalTone?: string;
    progressIndicators?: string[];
  }>(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  clientIdx: index("strategy_sessions_client_idx").on(table.clientId),
  coachIdx: index("strategy_sessions_coach_idx").on(table.coachId),
  scheduledAtIdx: index("strategy_sessions_scheduled_at_idx").on(table.scheduledAt),
  statusIdx: index("strategy_sessions_status_idx").on(table.status),
}));

export const coachAiSettings = pgTable("coach_ai_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull().unique(),
  globalPrompt: text("global_prompt"),
  methodology: text("methodology"),
  settings: jsonb("settings").$type<{
    tone?: string;
    focusAreas?: string[];
    avoidTopics?: string[];
    customInstructions?: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const clientAiOverrides = pgTable("client_ai_overrides", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id").references(() => clients.id).notNull().unique(),
  coachId: uuid("coach_id").references(() => coaches.id).notNull(),
  context: text("context"),
  topicsToPromote: text("topics_to_promote").array(),
  topicsToAvoid: text("topics_to_avoid").array(),
  customInstructions: text("custom_instructions"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  clientIdx: index("client_ai_overrides_client_idx").on(table.clientId),
  coachIdx: index("client_ai_overrides_coach_idx").on(table.coachId),
}));

export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertCoachSchema = createInsertSchema(coaches).omit({
  id: true,
  createdAt: true,
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  onboardedAt: true,
  createdAt: true,
});

export const insertGoalSchema = createInsertSchema(goals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
}).extend({
  timeframe: z.enum(['today', 'week', 'month', 'unscheduled']).default('unscheduled'),
});

export const insertCheckInSchema = createInsertSchema(checkIns).omit({
  id: true,
  createdAt: true,
  clientId: true,
  coachId: true,
}).extend({
  mood: z.number().int().min(1).max(10),
  energy: z.number().int().min(1).max(10),
  focus: z.number().int().min(1).max(10),
  progressNotes: z.string().optional(),
  challenges: z.string().optional(),
  gratitude: z.string().optional(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
  conversationId: true,
});

export const insertAiConversationSchema = createInsertSchema(aiConversations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertResourceSchema = createInsertSchema(resources).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertResourceEngagementSchema = createInsertSchema(resourceEngagement).omit({
  id: true,
  assignedAt: true,
  viewedAt: true,
  completedAt: true,
});

export const insertExerciseSchema = createInsertSchema(exercises).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertExerciseAssignmentSchema = createInsertSchema(exerciseAssignments).omit({
  id: true,
  assignedAt: true,
  completedAt: true,
});

export const insertInvitationSchema = createInsertSchema(invitations).omit({
  id: true,
  createdAt: true,
  acceptedAt: true,
  revokedAt: true,
}).extend({
  email: z.string().email('Valid email is required'),
});

export const insertStrategySessionSchema = createInsertSchema(strategySessions).omit({
  id: true,
  coachId: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
}).extend({
  title: z.string().min(1, 'Title is required'),
  scheduledAt: z.coerce.date(),
  duration: z.number().int().min(15).max(240).default(60),
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).default('scheduled'),
});

export const insertCoachAiSettingsSchema = createInsertSchema(coachAiSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClientAiOverridesSchema = createInsertSchema(clientAiOverrides).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertCoach = z.infer<typeof insertCoachSchema>;
export type Coach = typeof coaches.$inferSelect;

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;

export type InsertCheckIn = z.infer<typeof insertCheckInSchema>;
export type CheckIn = typeof checkIns.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export type InsertAiConversation = z.infer<typeof insertAiConversationSchema>;
export type AiConversation = typeof aiConversations.$inferSelect;

export type InsertResource = z.infer<typeof insertResourceSchema>;
export type Resource = typeof resources.$inferSelect;

export type InsertResourceEngagement = z.infer<typeof insertResourceEngagementSchema>;
export type ResourceEngagement = typeof resourceEngagement.$inferSelect;

export type InsertExercise = z.infer<typeof insertExerciseSchema>;
export type Exercise = typeof exercises.$inferSelect;

export type InsertExerciseAssignment = z.infer<typeof insertExerciseAssignmentSchema>;
export type ExerciseAssignment = typeof exerciseAssignments.$inferSelect;

export type InsertInvitation = z.infer<typeof insertInvitationSchema>;
export type Invitation = typeof invitations.$inferSelect;

export type InsertStrategySession = z.infer<typeof insertStrategySessionSchema>;
export type StrategySession = typeof strategySessions.$inferSelect;

export type InsertCoachAiSettings = z.infer<typeof insertCoachAiSettingsSchema>;
export type CoachAiSettings = typeof coachAiSettings.$inferSelect;

export type InsertClientAiOverrides = z.infer<typeof insertClientAiOverridesSchema>;
export type ClientAiOverrides = typeof clientAiOverrides.$inferSelect;

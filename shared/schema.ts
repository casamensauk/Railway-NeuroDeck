import { pgTable, text, serial, boolean, timestamp, uuid, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  portalPassId: text("portal_pass_id").unique(),
  username: text("username"),
  subscriptionStatus: text("subscription_status"),
  themePreference: text("theme_preference").default("blue"),
  themeIntensity: text("theme_intensity").default("3"),
  themeTextSize: text("theme_text_size").default("1"),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users);
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Express session table (created automatically by connect-pg-simple)
export const sessions = pgTable("session", {
  sid: text("sid").primaryKey(),
  sess: text("sess").notNull(),
  expire: timestamp("expire").notNull(),
});

// NeuroDeck — one per user (reset to start fresh)
export const neurodecks = pgTable("neurodecks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("conversation"),
  // 'conversation' | 'generating' | 'complete'
  readyToGenerate: boolean("ready_to_generate").notNull().default(false),
  documentJson: text("document_json"), // null until synthesis; JSON.stringify of NeuroDeckDocument
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Neurodeck = typeof neurodecks.$inferSelect;
export type InsertNeurodeck = typeof neurodecks.$inferInsert;

// Conversation messages for each deck
export const deckMessages = pgTable("deck_messages", {
  id: serial("id").primaryKey(),
  deckId: integer("deck_id")
    .notNull()
    .references(() => neurodecks.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type DeckMessage = typeof deckMessages.$inferSelect;
export type InsertDeckMessage = typeof deckMessages.$inferInsert;

// Public share tokens for completed decks
export const deckShares = pgTable("deck_shares", {
  id: serial("id").primaryKey(),
  deckId: integer("deck_id")
    .notNull()
    .references(() => neurodecks.id, { onDelete: "cascade" }),
  token: uuid("token").defaultRandom().notNull().unique(),
  passwordHash: text("password_hash"), // null = no password; format: "salt:hash"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type DeckShare = typeof deckShares.$inferSelect;
export type InsertDeckShare = typeof deckShares.$inferInsert;

// Shared document types
export interface NeuroDeckSection {
  title: string;
  content: string;
  bulletPoints: string[];
}

export interface NeuroDeckDocument {
  generatedAt: string;
  userFirstName: string;
  sections: {
    energyPatterns: NeuroDeckSection;
    focusAndFlow: NeuroDeckSection;
    communicationStyle: NeuroDeckSection;
    workingWithMe: NeuroDeckSection;
    stressSignals: NeuroDeckSection;
    reasonableAdjustments: NeuroDeckSection;
  };
}

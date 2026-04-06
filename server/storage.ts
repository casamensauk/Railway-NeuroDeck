import { db } from "./db";
import { users, neurodecks, deckMessages, deckShares } from "../shared/schema";
import type { Neurodeck, DeckMessage, DeckShare } from "../shared/schema";
import { eq, asc, desc } from "drizzle-orm";
import crypto from "crypto";

export const storage = {
  // User CRUD
  async getUserById(id: number) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  },

  async getUserByEmail(email: string) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  },

  async getUserByPortalPassId(portalPassId: string) {
    const [user] = await db.select().from(users).where(eq(users.portalPassId, portalPassId));
    return user;
  },

  async createUser(data: { email: string; portalPassId?: string; username?: string; subscriptionStatus?: string }) {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  },

  async updateUser(id: number, data: { portalPassId?: string; username?: string; subscriptionStatus?: string }) {
    const updateData: any = { updatedAt: new Date() };
    if (data.portalPassId !== undefined) updateData.portalPassId = data.portalPassId;
    if (data.username !== undefined) updateData.username = data.username;
    if (data.subscriptionStatus !== undefined) updateData.subscriptionStatus = data.subscriptionStatus;

    const [user] = await db.update(users).set(updateData).where(eq(users.id, id)).returning();
    return user;
  },

  async updateUserTheme(id: number, data: { themePreference?: string; themeIntensity?: string; themeTextSize?: string }) {
    const updateData: any = { updatedAt: new Date() };
    if (data.themePreference !== undefined) updateData.themePreference = data.themePreference;
    if (data.themeIntensity !== undefined) updateData.themeIntensity = data.themeIntensity;
    if (data.themeTextSize !== undefined) updateData.themeTextSize = data.themeTextSize;

    const [user] = await db.update(users).set(updateData).where(eq(users.id, id)).returning();
    return user;
  },

  // --- NeuroDeck ---

  async getDeckByUserId(userId: number): Promise<Neurodeck | undefined> {
    const [deck] = await db
      .select()
      .from(neurodecks)
      .where(eq(neurodecks.userId, userId))
      .orderBy(desc(neurodecks.createdAt))
      .limit(1);
    return deck;
  },

  async getDeckById(deckId: number): Promise<Neurodeck | undefined> {
    const [deck] = await db
      .select()
      .from(neurodecks)
      .where(eq(neurodecks.id, deckId))
      .limit(1);
    return deck;
  },

  async createDeck(userId: number): Promise<Neurodeck> {
    // Delete existing decks for this user (one deck per user)
    await db.delete(neurodecks).where(eq(neurodecks.userId, userId));
    const [deck] = await db
      .insert(neurodecks)
      .values({ userId, status: "conversation", readyToGenerate: false })
      .returning();
    return deck;
  },

  async updateDeck(
    deckId: number,
    data: { status?: string; readyToGenerate?: boolean; documentJson?: string | null }
  ): Promise<Neurodeck> {
    const updateData: any = { updatedAt: new Date() };
    if (data.status !== undefined) updateData.status = data.status;
    if (data.readyToGenerate !== undefined) updateData.readyToGenerate = data.readyToGenerate;
    if (data.documentJson !== undefined) updateData.documentJson = data.documentJson;
    const [deck] = await db
      .update(neurodecks)
      .set(updateData)
      .where(eq(neurodecks.id, deckId))
      .returning();
    return deck;
  },

  // --- Messages ---

  async getMessagesByDeckId(deckId: number): Promise<DeckMessage[]> {
    return db
      .select()
      .from(deckMessages)
      .where(eq(deckMessages.deckId, deckId))
      .orderBy(asc(deckMessages.createdAt));
  },

  async addMessage(
    deckId: number,
    role: "user" | "assistant",
    content: string
  ): Promise<DeckMessage> {
    const [message] = await db
      .insert(deckMessages)
      .values({ deckId, role, content })
      .returning();
    return message;
  },

  // --- Shares ---

  async getShareByDeckId(deckId: number): Promise<DeckShare | undefined> {
    const [share] = await db
      .select()
      .from(deckShares)
      .where(eq(deckShares.deckId, deckId))
      .limit(1);
    return share;
  },

  async getShareByToken(token: string): Promise<DeckShare | undefined> {
    const [share] = await db
      .select()
      .from(deckShares)
      .where(eq(deckShares.token, token))
      .limit(1);
    return share;
  },

  async createShare(deckId: number): Promise<DeckShare> {
    // Delete any existing share for this deck
    await db.delete(deckShares).where(eq(deckShares.deckId, deckId));
    const [share] = await db
      .insert(deckShares)
      .values({ deckId })
      .returning();
    return share;
  },

  async setSharePassword(shareId: number, password: string): Promise<void> {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto
      .createHash("sha256")
      .update(salt + password)
      .digest("hex");
    await db
      .update(deckShares)
      .set({ passwordHash: `${salt}:${hash}` })
      .where(eq(deckShares.id, shareId));
  },

  async clearSharePassword(shareId: number): Promise<void> {
    await db
      .update(deckShares)
      .set({ passwordHash: null })
      .where(eq(deckShares.id, shareId));
  },

  verifySharePassword(share: DeckShare, password: string): boolean {
    if (!share.passwordHash) return true;
    const [salt, hash] = share.passwordHash.split(":");
    const attempt = crypto
      .createHash("sha256")
      .update(salt + password)
      .digest("hex");
    return attempt === hash;
  },
};

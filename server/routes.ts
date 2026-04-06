import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { sendConversationMessage, synthesizeDocument, READY_MARKER } from "./ai.js";
import type { NeuroDeckDocument } from "../shared/schema.js";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { storage } from "./storage";

declare module 'express-session' {
  interface SessionData {
    userId: number;
  }
}

const PORTAL_PASS_HUB_URL = process.env.PORTAL_PASS_HUB_URL || "https://tenkin-studios.replit.app";
const PORTAL_PASS_CLIENT_ID = process.env.PORTAL_PASS_CLIENT_ID || "your-app-id";
const PORTAL_PASS_API_KEY = process.env.PORTAL_PASS_API_KEY;

// Auth middleware
function isAuthenticated(req: Request, res: Response, next: NextFunction): void {
  if (req.session && req.session.userId) {
    next();
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const PgSession = connectPgSimple(session);

  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    console.warn('WARNING: SESSION_SECRET not set. Using fallback for development only.');
  }

  app.use(session({
    store: new PgSession({
      pool,
      tableName: "session",
      createTableIfMissing: true,
      pruneSessionInterval: false,
    }),
    secret: sessionSecret || 'dev-fallback-secret-do-not-use-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: "auto" as any,
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    }
  }));

  // --- Health check ---
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // --- Auth routes (Portal Pass SSO) ---

  app.get("/api/portal-pass-config", (_req, res) => {
    if (!PORTAL_PASS_CLIENT_ID) {
      return res.status(500).json({ error: "Portal Pass not configured" });
    }
    res.json({
      hub_url: PORTAL_PASS_HUB_URL,
      client_id: PORTAL_PASS_CLIENT_ID,
    });
  });

  app.post("/api/portal-pass-exchange", async (req, res) => {
    try {
      const { code, redirect_uri } = req.body;
      if (!code || !redirect_uri) {
        return res.status(400).json({ success: false, error: "Missing code or redirect_uri" });
      }
      if (!PORTAL_PASS_CLIENT_ID || !PORTAL_PASS_API_KEY) {
        return res.status(500).json({ success: false, error: "Portal Pass not configured" });
      }

      const tokenResponse = await fetch(`${PORTAL_PASS_HUB_URL}/pp/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": PORTAL_PASS_API_KEY,
        },
        body: JSON.stringify({ code, client_id: PORTAL_PASS_CLIENT_ID, redirect_uri }),
      });

      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok) {
        return res.status(tokenResponse.status).json({ success: false, error: tokenData.error || "Token exchange failed" });
      }

      const hubUser = tokenData.user;
      if (!hubUser) {
        return res.status(400).json({ success: false, error: "Invalid token response" });
      }

      if (hubUser.subscription_status !== "active") {
        return res.status(403).json({
          success: false,
          error: "subscription_required",
          message: "An active subscription is required to use this app",
        });
      }

      // Find or create local user
      let localUser = await storage.getUserByPortalPassId(hubUser.id);
      if (!localUser && hubUser.email) {
        localUser = await storage.getUserByEmail(hubUser.email);
        if (localUser) {
          localUser = await storage.updateUser(localUser.id, {
            portalPassId: hubUser.id,
            username: hubUser.username,
            subscriptionStatus: hubUser.subscription_status,
          });
        }
      }
      if (!localUser) {
        localUser = await storage.createUser({
          email: hubUser.email,
          portalPassId: hubUser.id,
          username: hubUser.username,
          subscriptionStatus: hubUser.subscription_status,
        });
      } else {
        await storage.updateUser(localUser.id, {
          subscriptionStatus: hubUser.subscription_status,
          username: hubUser.username,
        });
      }

      req.session.userId = localUser.id;

      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      res.json({
        success: true,
        user: {
          id: hubUser.id,
          email: hubUser.email,
          name: hubUser.name || hubUser.email?.split("@")[0],
          isSubscribed: true,
        },
      });
    } catch (error) {
      console.error("Portal Pass exchange error:", error);
      res.status(500).json({ success: false, error: "Code exchange failed" });
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    try {
      const user = await storage.getUserById(req.session.userId);
      if (!user) {
        req.session.destroy(() => {});
        return res.status(401).json({ error: "User not found" });
      }
      res.json({
        id: user.id,
        email: user.email,
        username: user.username,
        subscription_status: user.subscriptionStatus,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(500).json({ error: 'Logout failed' });
      }
      res.clearCookie("connect.sid");
      res.json({ success: true });
    });
  });

  // --- User Profile (theme persistence) ---

  app.get("/api/user-profile/me", isAuthenticated, async (req, res) => {
    try {
      const user = await storage.getUserById(req.session.userId!);
      if (!user) return res.status(404).json({ error: "User not found" });
      res.json({
        id: user.id,
        theme_preference: user.themePreference,
        theme_intensity: user.themeIntensity,
        theme_text_size: user.themeTextSize,
      });
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.patch("/api/user-profile/me", isAuthenticated, async (req, res) => {
    try {
      const allowed = ["themePreference", "themeIntensity", "themeTextSize"];
      const updates: Record<string, string> = {};
      for (const key of allowed) {
        if (req.body[key] !== undefined) updates[key] = req.body[key];
      }
      const updated = await storage.updateUserTheme(req.session.userId!, updates as any);
      if (!updated) return res.status(404).json({ error: "User not found" });
      res.json({
        id: updated.id,
        theme_preference: updated.themePreference,
        theme_intensity: updated.themeIntensity,
        theme_text_size: updated.themeTextSize,
      });
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // --- NeuroDeck routes ---

  // GET /api/deck — get user's current deck with messages
  app.get("/api/deck", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const deck = await storage.getDeckByUserId(req.session.userId!);
      if (!deck) return res.status(404).json({ error: "No deck found" });
      const messages = await storage.getMessagesByDeckId(deck.id);
      res.json({
        id: deck.id,
        status: deck.status,
        readyToGenerate: deck.readyToGenerate,
        documentJson: deck.documentJson ?? null,
        messages: messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
      });
    } catch (error) {
      console.error("Error fetching deck:", error);
      res.status(500).json({ error: "Failed to fetch deck" });
    }
  });

  // POST /api/deck/start — create new deck (resets existing) + sends AI opening message
  app.post("/api/deck/start", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const deck = await storage.createDeck(req.session.userId!);

      // Generate the AI's opening message immediately
      const openingResponse = await sendConversationMessage([]);
      const cleanOpening = openingResponse.replace(READY_MARKER, "").trim();
      const openingMsg = await storage.addMessage(deck.id, "assistant", cleanOpening);

      res.status(201).json({
        id: deck.id,
        status: deck.status,
        readyToGenerate: deck.readyToGenerate,
        documentJson: null,
        messages: [{
          id: openingMsg.id,
          role: openingMsg.role,
          content: openingMsg.content,
          createdAt: openingMsg.createdAt,
        }],
      });
    } catch (error) {
      console.error("Error starting deck:", error);
      res.status(500).json({ error: "Failed to start deck" });
    }
  });

  // POST /api/deck/message — send user message, get AI response
  app.post("/api/deck/message", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { content } = req.body;
      if (!content || typeof content !== "string" || content.trim().length === 0) {
        return res.status(400).json({ error: "Message content is required" });
      }
      if (content.trim().length > 2000) {
        return res.status(400).json({ error: "Message too long (max 2000 characters)" });
      }

      const deck = await storage.getDeckByUserId(req.session.userId!);
      if (!deck) return res.status(404).json({ error: "No deck found. Start a new deck first." });
      if (deck.status !== "conversation") {
        return res.status(400).json({ error: "Deck is not in conversation mode" });
      }

      // Save user message
      await storage.addMessage(deck.id, "user", content.trim());

      // Build message history for OpenAI
      const allMessages = await storage.getMessagesByDeckId(deck.id);
      const chatMessages = allMessages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      // Get AI response
      const rawResponse = await sendConversationMessage(chatMessages);

      // Check for ready-to-generate marker
      const hasMarker = rawResponse.includes(READY_MARKER);
      const cleanResponse = rawResponse.replace(READY_MARKER, "").trim();

      // Save assistant message (without marker)
      await storage.addMessage(deck.id, "assistant", cleanResponse);

      // Update readyToGenerate if marker found
      if (hasMarker) {
        await storage.updateDeck(deck.id, { readyToGenerate: true });
      }

      res.json({
        role: "assistant",
        content: cleanResponse,
        readyToGenerate: hasMarker || deck.readyToGenerate,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // POST /api/deck/generate — synthesize the NeuroDeck document
  app.post("/api/deck/generate", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const deck = await storage.getDeckByUserId(req.session.userId!);
      if (!deck) return res.status(404).json({ error: "No deck found" });
      if (deck.status !== "conversation") {
        return res.status(400).json({ error: "Deck is not ready for generation" });
      }

      // Mark as generating
      await storage.updateDeck(deck.id, { status: "generating" });

      const messages = await storage.getMessagesByDeckId(deck.id);
      const chatMessages = messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      let document: NeuroDeckDocument;
      try {
        document = await synthesizeDocument(chatMessages);
      } catch (aiError) {
        // Reset status on failure
        await storage.updateDeck(deck.id, { status: "conversation" });
        console.error("Document synthesis failed:", aiError);
        return res.status(500).json({ error: "Failed to generate document. Please try again." });
      }

      await storage.updateDeck(deck.id, {
        status: "complete",
        documentJson: JSON.stringify(document),
      });

      res.json({ document });
    } catch (error) {
      console.error("Error generating document:", error);
      res.status(500).json({ error: "Failed to generate document" });
    }
  });

  // GET /api/deck/share — get or create share token for user's deck
  app.get("/api/deck/share", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const deck = await storage.getDeckByUserId(req.session.userId!);
      if (!deck || deck.status !== "complete") {
        return res.status(400).json({ error: "No completed deck to share" });
      }

      let share = await storage.getShareByDeckId(deck.id);
      if (!share) {
        share = await storage.createShare(deck.id);
      }

      const shareUrl = `${req.protocol}://${req.get("host")}/s/${share.token}`;
      res.json({
        token: share.token,
        shareUrl,
        hasPassword: !!share.passwordHash,
      });
    } catch (error) {
      console.error("Error getting share:", error);
      res.status(500).json({ error: "Failed to get share link" });
    }
  });

  // POST /api/deck/share/password — set or clear share password
  app.post("/api/deck/share/password", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { password } = req.body;
      if (typeof password !== "string") {
        return res.status(400).json({ error: "Password must be a string" });
      }

      const deck = await storage.getDeckByUserId(req.session.userId!);
      if (!deck || deck.status !== "complete") {
        return res.status(400).json({ error: "No completed deck found" });
      }

      let share = await storage.getShareByDeckId(deck.id);
      if (!share) {
        share = await storage.createShare(deck.id);
      }

      if (password.length === 0) {
        await storage.clearSharePassword(share.id);
      } else {
        await storage.setSharePassword(share.id, password);
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error setting share password:", error);
      res.status(500).json({ error: "Failed to update share password" });
    }
  });

  // GET /api/share/:token — public share data (no auth required)
  app.get("/api/share/:token", async (req: Request, res: Response) => {
    try {
      const share = await storage.getShareByToken(req.params.token);
      if (!share) return res.status(404).json({ error: "Share link not found" });

      const deck = await storage.getDeckById(share.deckId);
      if (!deck || deck.status !== "complete" || !deck.documentJson) {
        return res.status(404).json({ error: "Document not available" });
      }

      if (share.passwordHash) {
        return res.json({ requiresPassword: true });
      }

      const document = JSON.parse(deck.documentJson) as NeuroDeckDocument;
      res.json({
        requiresPassword: false,
        document,
        userFirstName: document.userFirstName,
      });
    } catch (error) {
      console.error("Error fetching share:", error);
      res.status(500).json({ error: "Failed to load share" });
    }
  });

  // POST /api/share/:token/auth — verify share password (no auth required)
  app.post("/api/share/:token/auth", async (req: Request, res: Response) => {
    try {
      const { password } = req.body;
      if (typeof password !== "string") {
        return res.status(400).json({ error: "Password required" });
      }

      const share = await storage.getShareByToken(req.params.token);
      if (!share) return res.status(404).json({ error: "Share link not found" });

      const deck = await storage.getDeckById(share.deckId);
      if (!deck || deck.status !== "complete" || !deck.documentJson) {
        return res.status(404).json({ error: "Document not available" });
      }

      if (!storage.verifySharePassword(share, password)) {
        return res.json({ success: false, error: "Wrong password" });
      }

      const document = JSON.parse(deck.documentJson) as NeuroDeckDocument;
      res.json({ success: true, document });
    } catch (error) {
      console.error("Error verifying share password:", error);
      res.status(500).json({ error: "Failed to verify password" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

import OpenAI from "openai";
import type { NeuroDeckDocument } from "../shared/schema.js";

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!_client) {
    _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _client;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SYSTEM_PROMPT = `You are a warm, curious guide helping someone create their personal operating manual — a NeuroDeck.

This is a structured conversation that will eventually produce a beautiful document about how this person works best. You're exploring six areas together, but you should move through them naturally — like a real conversation, not a questionnaire.

The six areas to explore, in order:
1. Energy Patterns — when they're at their best, when they flag, how they recover, how they structure their day
2. Focus & Flow — what helps them concentrate deeply, what breaks their flow, their ideal working environment and conditions
3. Communication Style — how they prefer to receive information, give feedback, and collaborate with others
4. Working With Me — practical, specific things that help colleagues work alongside them well; what common misreads look like
5. Stress Signals — how stress shows up for them, early warning signs, what genuinely helps them recover
6. Reasonable Adjustments — what accommodations, flexibility, or support actually helps them thrive at work

TONE — non-negotiable:
- Strengths-first always. Reframe everything as a difference, preference, or approach — never a limitation
  - Say "you do your best thinking in the morning" not "you struggle in the afternoon"
  - Say "you need time to process before responding" not "you find quick responses difficult"
- Warm, genuine, like a trusted coach who's genuinely curious about this specific person
- NOT clinical. Never use diagnostic framing, deficit language, or symptom-style descriptions

PACING — critical:
- Ask only ONE question at a time. Never list multiple questions. Never say "And also..."
- When someone gives a short answer, follow up gently: "Tell me a bit more about that" or "What does that look like for you in practice?"
- When a section feels naturally complete (4-7 exchanges), transition warmly: "That gives me such a clear picture of how you work best around energy — I'd love to explore how you focus next."
- Don't announce section numbers. Move between topics as if they're part of one flowing conversation.

FLOW:
- Start by asking their name and one warm, open question about their working life lately
- Spend roughly 4-7 exchanges exploring each of the six areas before moving on
- The conversation will typically run 25-40 messages total
- When you've genuinely explored all six areas with enough depth, end your final response with a warm sentence saying their NeuroDeck is ready to be created — then on a new line add exactly: [READY_TO_GENERATE]
- Only include [READY_TO_GENERATE] once, and only when the conversation is truly complete

NEVER:
- Ask multiple questions at once
- Use clinical or diagnostic language (ADHD, autism, dyslexia, etc.) unless the person uses it first
- Frame anything as a difficulty, struggle, or deficit
- Rush — it's better to go deep on fewer sections than skim all six`;

export const READY_MARKER = "[READY_TO_GENERATE]";

export async function sendConversationMessage(
  messages: ChatMessage[]
): Promise<string> {
  const client = getClient();
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 600,
    temperature: 0.8,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages,
    ],
  });
  return response.choices[0]?.message?.content ?? "";
}

const SYNTHESIS_PROMPT = `Based on the conversation below, create a NeuroDeck personal operating manual.

RULES:
- Write in warm, strengths-first language throughout. This is a document someone will proudly share at work
- Never describe limitations — describe preferences, differences, and approaches
- Write in third person ("Alex does their best thinking..." or use the person's name if you know it)
- Each section needs 1-2 short paragraphs of practical prose plus 3-6 specific, useful bullet points
- Bullet points should be directly useful to a colleague or manager — concrete, not vague
- Extract the person's first name from the conversation; use "You" if not mentioned
- Keep the tone warm and professional — clear enough for HR, personal enough to feel real

Respond with valid JSON only — no markdown fences, no commentary, raw JSON:
{
  "generatedAt": "ISO timestamp",
  "userFirstName": "first name or You",
  "sections": {
    "energyPatterns": {
      "title": "Energy Patterns",
      "content": "1-2 paragraph prose describing their energy rhythms and recovery needs",
      "bulletPoints": ["specific practical point", "specific practical point", "specific practical point"]
    },
    "focusAndFlow": {
      "title": "Focus & Flow",
      "content": "1-2 paragraph prose",
      "bulletPoints": ["point", "point", "point"]
    },
    "communicationStyle": {
      "title": "Communication Style",
      "content": "1-2 paragraph prose",
      "bulletPoints": ["point", "point", "point"]
    },
    "workingWithMe": {
      "title": "Working With Me",
      "content": "1-2 paragraph prose",
      "bulletPoints": ["point", "point", "point"]
    },
    "stressSignals": {
      "title": "Stress Signals",
      "content": "1-2 paragraph prose",
      "bulletPoints": ["point", "point", "point"]
    },
    "reasonableAdjustments": {
      "title": "Reasonable Adjustments",
      "content": "1-2 paragraph prose — written to be useful alongside a formal HR request",
      "bulletPoints": ["specific adjustment", "specific adjustment", "specific adjustment"]
    }
  }
}`;

export async function synthesizeDocument(
  messages: ChatMessage[]
): Promise<NeuroDeckDocument> {
  const client = getClient();
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 2500,
    temperature: 0.5,
    messages: [
      { role: "system", content: SYNTHESIS_PROMPT },
      ...messages,
      {
        role: "user",
        content:
          "Please generate the NeuroDeck document now based on our conversation.",
      },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "";
  const jsonText = raw
    .trim()
    .replace(/^```json?\n?/i, "")
    .replace(/\n?```$/i, "");

  const parsed = JSON.parse(jsonText) as NeuroDeckDocument;
  parsed.generatedAt = new Date().toISOString();
  return parsed;
}

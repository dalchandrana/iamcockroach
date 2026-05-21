import { validateContent } from "@/lib/utils/profanity";
import type { BotPersona } from "./types";

const AI_TELL_PATTERNS = [
  /as an ai/i,
  /i'?m an ai/i,
  /language model/i,
  /happy to help/i,
  /great question/i,
  /here are \d+ (tips|ways|points)/i,
  /in conclusion,/i,
  /feel free to/i,
];

export function validateBotComment(body: string, persona: BotPersona): string | null {
  const profanity = validateContent("", body);
  if (profanity) return profanity;

  const max = persona.reply_length?.max ?? 600;
  const min = persona.reply_length?.min ?? 8;
  if (body.length > max) return `Comment too long (max ${max})`;
  if (body.trim().length < min) return `Comment too short (min ${min})`;

  for (const phrase of persona.never ?? []) {
    if (body.toLowerCase().includes(phrase.toLowerCase())) {
      return `Contains blocked phrase`;
    }
  }

  for (const pattern of AI_TELL_PATTERNS) {
    if (pattern.test(body)) return "Sounds too AI-like";
  }

  return null;
}

export function similarityRatio(a: string, b: string): number {
  const wa = new Set(a.toLowerCase().split(/\s+/));
  const wb = new Set(b.toLowerCase().split(/\s+/));
  if (wa.size === 0 || wb.size === 0) return 0;
  let inter = 0;
  wa.forEach((w) => {
    if (wb.has(w)) inter++;
  });
  return inter / Math.max(wa.size, wb.size);
}

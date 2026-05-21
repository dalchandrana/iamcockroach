const BLOCKLIST = [
  "kill yourself", "kys", "nazi", "terrorist",
  // Add more as needed - keep minimal for MVP
];

export function containsProfanity(text: string): boolean {
  const lower = text.toLowerCase();
  return BLOCKLIST.some((word) => lower.includes(word));
}

export function validateContent(title: string, body?: string): string | null {
  if (containsProfanity(title)) return "Title contains inappropriate content";
  if (body && containsProfanity(body)) return "Body contains inappropriate content";
  return null;
}

const ADJECTIVES = [
  "Silent", "Restless", "Stubborn", "Fearless", "Wandering", "Rising",
  "Hidden", "Loud", "Hungry", "Tired", "Curious", "Bold", "Lost", "Free",
  "Burning", "Sharp", "Dark", "Raw", "Rogue", "Wild", "Cracked", "Broken",
  "Woke", "Blazing", "Cold", "Electric", "Neon", "Hollow", "Fierce", "Feral",
];

const TYPE_SLUGS: Record<string, string> = {
  developer: "Developer",
  designer: "Designer",
  creator: "Creator",
  journalist: "Journalist",
  rti: "Activist",
  student: "Student",
  doctor: "Doctor",
  lawyer: "Lawyer",
  teacher: "Teacher",
  dancer: "Dancer",
  filmmaker: "Filmmaker",
  entrepreneur: "Entrepreneur",
  unemployed: "Survivor",
  other: "Roach",
};

export function getTypeSlug(typeId: string, customType?: string): string {
  if (typeId === "other" && customType) {
    return customType.replace(/\s+/g, "").slice(0, 20);
  }
  return TYPE_SLUGS[typeId] || "Roach";
}

export function generateUsername(
  typeId: string,
  customType?: string,
  seed?: number
): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const typeSlug = getTypeSlug(typeId, customType);
  const num = seed !== undefined
    ? String(seed % 10000).padStart(4, "0")
    : String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `${adj}${typeSlug}#${num}`;
}

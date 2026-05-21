function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

function seededRandom(seed: number, index: number): number {
  const x = Math.sin(seed + index) * 10000;
  return x - Math.floor(x);
}

const BODY_COLORS = ["#8B4513", "#A0522D", "#C45F00", "#6B4423", "#D2691E"];
const EYE_COLORS = ["#7FFF00", "#FF6B6B", "#4ECDC4", "#FFE66D", "#C45F00"];
const MARKING_PATTERNS = ["stripe", "dots", "none"] as const;

export function generateCockroachAvatar(username: string, size = 80): string {
  const seed = hashString(username);
  const bodyColor = BODY_COLORS[Math.floor(seededRandom(seed, 1) * BODY_COLORS.length)];
  const eyeColor = EYE_COLORS[Math.floor(seededRandom(seed, 2) * EYE_COLORS.length)];
  const antennaLen = 12 + Math.floor(seededRandom(seed, 3) * 10);
  const antennaCurve = seededRandom(seed, 4) > 0.5 ? "curved" : "straight";
  const marking = MARKING_PATTERNS[Math.floor(seededRandom(seed, 5) * 3)];
  const legStyle = seededRandom(seed, 6) > 0.5 ? "thin" : "thick";
  const legWidth = legStyle === "thin" ? 1.5 : 2.5;

  const cx = size / 2;
  const cy = size / 2 + 4;

  const leftAntenna =
    antennaCurve === "curved"
      ? `M ${cx - 8} ${cy - 12} Q ${cx - 20} ${cy - antennaLen - 8} ${cx - 14} ${cy - antennaLen}`
      : `M ${cx - 8} ${cy - 12} L ${cx - 12} ${cy - antennaLen}`;

  const rightAntenna =
    antennaCurve === "curved"
      ? `M ${cx + 8} ${cy - 12} Q ${cx + 20} ${cy - antennaLen - 8} ${cx + 14} ${cy - antennaLen}`
      : `M ${cx + 8} ${cy - 12} L ${cx + 12} ${cy - antennaLen}`;

  let markings = "";
  if (marking === "stripe") {
    markings = `<line x1="${cx - 10}" y1="${cy}" x2="${cx + 10}" y2="${cy}" stroke="${eyeColor}" stroke-width="2" opacity="0.5"/>`;
  } else if (marking === "dots") {
    markings = `<circle cx="${cx - 6}" cy="${cy + 2}" r="2" fill="${eyeColor}" opacity="0.4"/>
      <circle cx="${cx + 6}" cy="${cy + 2}" r="2" fill="${eyeColor}" opacity="0.4"/>`;
  }

  const legs = [-18, -10, -2, 6, 14].map((offset) => `
    <line x1="${cx + offset}" y1="${cy + 10}" x2="${cx + offset - 6}" y2="${cy + 22}" stroke="${bodyColor}" stroke-width="${legWidth}" stroke-linecap="round"/>
    <line x1="${cx + offset}" y1="${cy + 10}" x2="${cx + offset + 6}" y2="${cy + 22}" stroke="${bodyColor}" stroke-width="${legWidth}" stroke-linecap="round"/>
  `).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" fill="#1E1A17" rx="8"/>
    ${legs}
    <ellipse cx="${cx}" cy="${cy + 4}" rx="18" ry="14" fill="${bodyColor}"/>
    <ellipse cx="${cx}" cy="${cy - 6}" rx="12" ry="10" fill="${bodyColor}" opacity="0.9"/>
    ${markings}
    <path d="${leftAntenna}" stroke="${bodyColor}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="${rightAntenna}" stroke="${bodyColor}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="${cx - 5}" cy="${cy - 8}" r="4" fill="${eyeColor}"/>
    <circle cx="${cx + 5}" cy="${cy - 8}" r="4" fill="${eyeColor}"/>
    <circle cx="${cx - 4}" cy="${cy - 9}" r="1.5" fill="#0F0F0F"/>
    <circle cx="${cx + 6}" cy="${cy - 9}" r="1.5" fill="#0F0F0F"/>
  </svg>`;
}

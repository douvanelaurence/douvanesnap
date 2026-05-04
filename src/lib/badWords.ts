// Lightweight bad-words filter (FR/EN). Replaces matches with ***.
// Conservative list to avoid false positives.
const WORDS = [
  "fuck","shit","bitch","asshole","cunt","bastard","dick","pussy",
  "merde","putain","connard","salope","encule","enculé","pute","con","conne",
  "nigger","negro","faggot","retard","retarded",
];

const RX = new RegExp("\\b(" + WORDS.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "gi");

export function cleanText(text: string): { clean: string; filtered: boolean } {
  if (!text) return { clean: text, filtered: false };
  let filtered = false;
  const clean = text.replace(RX, (m) => { filtered = true; return "*".repeat(m.length); });
  return { clean, filtered };
}

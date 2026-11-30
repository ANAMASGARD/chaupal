export const COLORS = {
  yellow: { hex: "#ffc300", en: "yellow", hi: "पीला", aliases: ["peela", "pila", "पीला", "पीली", "haldi"] },
  red: { hex: "#e5383b", en: "red", hi: "लाल", aliases: ["laal", "lal", "लाल", "sindoor"] },
  green: { hex: "#2a9d3f", en: "green", hi: "हरा", aliases: ["hara", "hari", "हरा", "हरी"] },
  blue: { hex: "#2f3a8f", en: "blue", hi: "नीला", aliases: ["neela", "nila", "नीला", "नीली"] },
  orange: { hex: "#fb8500", en: "orange", hi: "नारंगी", aliases: ["narangi", "kesari", "नारंगी", "केसरी", "saffron"] },
  pink: { hex: "#f72585", en: "pink", hi: "गुलाबी", aliases: ["gulabi", "गुलाबी"] },
  purple: { hex: "#7b2cbf", en: "purple", hi: "बैंगनी", aliases: ["baingani", "jamuni", "बैंगनी", "जामुनी"] },
  white: { hex: "#ffffff", en: "white", hi: "सफ़ेद", aliases: ["safed", "सफ़ेद", "सफेद"] },
  teal: { hex: "#0e7c7b", en: "peacock blue", hi: "मोरपंखी", aliases: ["mor", "morpankhi", "मोरपंखी", "peacock"] },
} as const;

export type ColorName = keyof typeof COLORS;

export function resolveColor(input: string): ColorName | null {
  const key = input.trim().toLowerCase();
  for (const [name, color] of Object.entries(COLORS)) {
    if (name === key || color.en === key || (color.aliases as readonly string[]).includes(key)) return name as ColorName;
  }
  return null;
}

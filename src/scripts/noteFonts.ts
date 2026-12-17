export const noteFonts = [
  "Default",
  "Instrument Sans",
  "Bricolage Grotesque",
  "Manrope",
  "Source Serif 4",
  "DM Sans",
  "Inter",
  "IBM Plex Serif",
  "Gamja Flower",
] as const;

export type NoteFont = (typeof noteFonts)[number] | "Elegant" | "Fun";

export function fontName(font: NoteFont) {
  if (font === "Elegant") return "IBM Plex Serif";
  if (font === "Fun") return "Gamja Flower";
  return font;
}

export function fontFamily(font: NoteFont) {
  const name = fontName(font);
  switch (name) {
    case "Default":
      return "var(--body-face), sans-serif";
    case "IBM Plex Serif":
      return "var(--font-ibm-serif), Georgia, serif";
    case "Gamja Flower":
      return "var(--font-gamja), cursive";
    default:
      return '"' + name + ' Variable", sans-serif';
  }
}

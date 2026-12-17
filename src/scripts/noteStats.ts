import type { Descendant } from "slate";
import { plainText } from "./exporting.ts";

/** Structural boundaries separate words without adding typed characters. */
export function noteStats(value: Descendant[]) {
  const text = value.map((node) => plainText(node, "\uFFFC")).join("\n");
  const words = text.match(/[\p{L}\p{N}\p{M}]+/gu)?.length ?? 0;
  const characters = Array.from(text.replace(/[\r\n\t]/g, "")).length;
  return { words, characters };
}

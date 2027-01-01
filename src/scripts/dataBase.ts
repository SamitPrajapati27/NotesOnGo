import type { NoteData } from "../types/BasicTypes";
import { noteIcons } from "./noteIcons.ts";
import { validSpans } from "./tableGrid.ts";
import type { CustomElement } from "../types/NewSlateTypes";
import { noteFonts } from "./noteFonts.ts";
import { normalizeLinkUrl } from "./urls.ts";

export const NOTES_STORAGE_KEY = "notes-on-go:notes:v1";

export type NoteCollection = {
  version: 1;
  notes: NoteData[];
  activeNoteId: string;
};

/**
 * Create a blank paragraph note with a fresh ID and matching creation and update timestamps.
 */
export function createNote(): NoteData {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID().replace(/-/g, "").slice(0, 12),
    title: "Untitled Note",
    data: [{ type: "paragraph", children: [{ text: "" }] }],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a versioned collection containing one blank, selected note.
 */
export function createCollection(): NoteCollection {
  const note = createNote();
  return { version: 1, notes: [note], activeNoteId: note.id };
}

/**
 * Check whether an unknown value is a non-null object rather than an array.
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const blockTypes = new Set([
  "summary", "paragraph", "heading-one", "heading-two", "heading-three",
  "heading-four", "heading-five", "heading-six", "quote", "code-block",
  "numbered-list", "bulleted-list", "letter-list", "task-list",
  "task-item", "list-item", "link", "table", "table-row", "table-cell",
]);

/**
 * Recursively validate supported Slate nodes, marks, and links with a depth limit of 100.
 */
function isNode(value: unknown, depth = 0, parent?: string): boolean {
  if (!isObject(value) || depth > 100) return false;
  if ((parent === "table" || parent === "table-row") && !Array.isArray(value.children)) return false;
  if (parent === "table" && value.type !== "table-row") return false;
  if (parent === "table-row" && value.type !== "table-cell") return false;
  if (value.type === "icon") {
    return depth > 0 && parent !== "link" && typeof value.icon === "string" && Object.hasOwn(noteIcons, value.icon)
      && Array.isArray(value.children) && value.children.length === 1 && isObject(value.children[0])
      && value.children[0].text === "" && !("children" in value.children[0]);
  }
  if (value.language !== undefined && (typeof value.language !== "string" || !/^[\w.+#-]{1,64}$/.test(value.language))) return false;
  if (value.type === "summary" && depth !== 0) return false;
  if ((parent === "table-cell" || parent === "summary") && value.type !== "link" && typeof value.text !== "string") return false;
  if (value.type === "table-row" && parent !== "table") return false;
  if (value.type === "table-cell" && parent !== "table-row") return false;
  if (value.type === "table") {
    if (depth !== 0 || !Array.isArray(value.children)) return false;
    const width = value.children[0]?.children?.length;
    if (value.frontMatter !== undefined && (value.frontMatter !== true || width !== 2)) return false;
    if (!width || !value.children.every(row => row?.children?.length === width)) return false;
  }
  if (typeof value.text === "string" && !("children" in value)) {
    return ["bold", "italic", "underline", "strike", "code", "highlight"].every(
      (key) => value[key] === undefined || typeof value[key] === "boolean",
    );
  }
  return typeof value.type === "string" && blockTypes.has(value.type)
    && (value.type !== "link" || (typeof value.url === "string" && normalizeLinkUrl(value.url) !== null
      && Array.isArray(value.children) && value.children.every((child) => isObject(child) && typeof child.text === "string")))
    && Array.isArray(value.children) && value.children.length > 0
    && value.children.every((child: unknown) => isNode(child, depth + 1, value.type as string))
    && (value.type !== "table" || validSpans(value as CustomElement))
    && (value.checked === undefined || typeof value.checked === "boolean");
}

/** Validate both file imports and clipboard fragments before adding them to a note. */
export function isDocument(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0
    && value.every(node => isObject(node) && node.type !== "link" && "children" in node && isNode(node));
}

/**
 * Validate persisted note fields and require a nonempty document of supported block nodes.
 */
export function isNote(value: unknown): value is NoteData {
  return isObject(value) && typeof value.id === "string" && value.id.length > 0
    && (value.starred === undefined || typeof value.starred === "boolean")
    && typeof value.title === "string"
    && (value.font === undefined || [...noteFonts, "Elegant", "Fun"].includes(value.font as string))
    && typeof value.createdAt === "string" && typeof value.updatedAt === "string"
    && isDocument(value.data);
}

/**
 * Parse and validate stored JSON, rejecting duplicate IDs and repairing an absent active note.
 * @throws Error If JSON or the collection structure is invalid.
 */
export function parseCollection(raw: string): NoteCollection {
  const value: unknown = JSON.parse(raw);
  if (!isObject(value) || value.version !== 1 || !Array.isArray(value.notes)
    || !value.notes.every(isNote) || typeof value.activeNoteId !== "string"
    || new Set(value.notes.map((note) => note.id)).size !== value.notes.length) {
    throw new Error("Invalid note collection");
  }
  if (value.notes.length === 0) return createCollection();
  return {
    version: 1,
    notes: value.notes,
    activeNoteId: value.notes.some((note) => note.id === value.activeNoteId)
      ? value.activeNoteId : value.notes[0].id,
  };
}

/**
 * Remove a matching note and choose a remaining active note, creating a blank note if needed.
 */
export function removeNote(collection: NoteCollection, id: string): NoteCollection {
  if (!collection.notes.some((note) => note.id === id)) return collection;
  const notes = collection.notes.filter((note) => note.id !== id);
  if (notes.length === 0) return createCollection();
  return {
    ...collection,
    notes,
    activeNoteId: collection.activeNoteId === id ? notes[0].id : collection.activeNoteId,
  };
}

export class NoteConflictError extends Error {}

/** Write only if storage still matches the snapshot this tab loaded or saved. */
export function persistCollection(
  storage: Pick<Storage, "getItem" | "setItem">,
  expected: string | null,
  collection: NoteCollection,
): string {
  if (storage.getItem(NOTES_STORAGE_KEY) !== expected) {
    throw new NoteConflictError("Notes changed in another tab");
  }
  const serialized = JSON.stringify(collection);
  storage.setItem(NOTES_STORAGE_KEY, serialized);
  return serialized;
}

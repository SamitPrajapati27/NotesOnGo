import { createSiteStorage, load, pack, parse } from "@anish-thapa4/forma";
import type { SettingData } from "../types/BasicTypes";
import { NOTES_STORAGE_KEY, parseCollection, type NoteCollection } from "./dataBase.ts";

const site = "notes-on-go";
type Preferences = Pick<SettingData, "toolTip" | "markdownShortcuts" | "markdownPaste" | "appearance">;
export const preferences = createSiteStorage<{ editor: Preferences }>(site, {
  section: "preferences",
  version: 1,
});

export function readPreferences(): Preferences {
  let editor = preferences.read("editor");
  if (!editor) {
    let legacy: Partial<Preferences> = {};
    try {
      legacy = JSON.parse(localStorage.getItem("notes-on-go-preferences") || "{}");
    } catch {
      /* Optional preferences can be reset independently. */
    }
    editor = { markdownPaste: true, toolTip: legacy?.toolTip !== false, markdownShortcuts: legacy?.markdownShortcuts !== false, appearance: load("notes-on-go-appearance") };
  }
  let appearance;
  try {
    appearance = parse(pack(editor.appearance));
  } catch {
    appearance = load("notes-on-go-appearance");
  }
  return {
    appearance,
    toolTip: editor?.toolTip !== false,
    markdownPaste: editor?.markdownPaste !== false,
    markdownShortcuts: editor?.markdownShortcuts !== false,
  };
}

const library = () =>
  createSiteStorage<{ collection: NoteCollection }>(site, { section: "notes", version: 1 });
export const noteStore = library();

// Forma retains pending changes on failed writes. Compare against a fresh disk
// reader so retries never treat an unsaved draft as a conflicting tab.
export const noteStorage = {
  getItem() {
    const disk = library();
    if (localStorage.getItem(disk.key) === null) return localStorage.getItem(NOTES_STORAGE_KEY);
    const collection = disk.read("collection");
    if (!collection) throw new Error("Unreadable note library");
    return JSON.stringify(collection);
  },
  setItem(_key: string, raw: string) {
    if (!noteStore.save("collection", parseCollection(raw))) throw new Error("Storage unavailable");
  },
};

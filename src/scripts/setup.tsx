import { shortcutData, SettingData } from "../types/BasicTypes";
import { useEffect, useState } from "react";
import { preferences, readPreferences } from "./siteStorage";
import { defaults, apply } from "@anish-thapa4/forma";
// Used for Settings //
/**
 * Initialize persistent display preferences and expose their state setter.
 */
export function useSettings() {
  const [settings, setSettings] = useState<SettingData>({
    appearance: defaults,
    font: "Default",
    spacing: 10,
    toolTip: true,
    markdownShortcuts: true,
    markdownPaste: true,
  });
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    const refresh = () => {
      const editor = readPreferences();
      setSettings(previous => ({ ...previous, ...editor }));
    };
    refresh();
    // Load browser-only preferences after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoaded(true);
    return preferences.subscribe(refresh);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const { appearance, toolTip, markdownShortcuts, markdownPaste } = settings;
    document.documentElement.dataset.tooltips = String(toolTip);
    const editor = { appearance, toolTip, markdownShortcuts, markdownPaste };
    if (JSON.stringify(preferences.read("editor")) === JSON.stringify(editor)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(preferences.save("editor", editor));
  }, [loaded, settings]);
  useEffect(() => {
    if (!loaded) return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      apply(settings.appearance);
      const root = document.documentElement;
      root.classList.toggle("dark", root.dataset.effectiveMode === "dark");
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [loaded, settings.appearance]);
  return { settings, setSettings, saved };
}

// Popups //
/**
 * Manage a dialog’s visibility and expose its title, open/close actions, and shared props.
 */
export function usePopup(title: string) {
  const [isOpen, setIsOpen] = useState(false);
  /**
   * Open the dialog controlled by this hook.
   */
  const open = () => setIsOpen(true);
  /**
   * Close the dialog controlled by this hook.
   */
  const close = () => setIsOpen(false);
  return {
    isOpen,
    open,
    close,
    title,
    popupProps: {
      isOpen,
      onClose: close,
      title,
    },
  };
}
export type PopupController = ReturnType<typeof usePopup>;

export const shortcuts: Array<shortcutData> = [
  {
    shortcut: "⌘ / Ctrl + B",
    action: "Bold",
  },
  {
    shortcut: "⌘ / Ctrl + I",
    action: "Italic",
  },
  {
    shortcut: "⌘ / Ctrl + U",
    action: "Underline",
  },
  { shortcut: "⌘ / Ctrl + Shift + X", action: "Strikethrough" },
  { shortcut: "⌘ / Ctrl + Shift + H", action: "Highlight" },
  { shortcut: "⌘ / Ctrl + E", action: "Inline code" },
  { shortcut: "⌘ / Ctrl + Shift + V", action: "Paste as plain text" },
  { shortcut: "⌘ / Ctrl + K", action: "Insert or edit link" },
  { shortcut: "⌘ / Ctrl + Z", action: "Undo" },
  { shortcut: "⌘ / Ctrl + Shift + Z", action: "Redo" },
];

// Shared file transfer configuration.
export const noteFileFormats = [
  {
    type: "md",
    title: "Markdown",
    detail: "Text with formatting",
    icon: "material-symbols:markdown-outline-rounded",
  },
  {
    type: "txt",
    title: "Txt File",
    detail: "Just the words",
    icon: "material-symbols:description-outline-rounded",
  },
  {
    type: "json",
    title: "JSON",
    detail: "Keep all note formatting",
    icon: "material-symbols:inventory-2-outline-rounded",
  },
] as const;

export const noteFileConfig = {
  defaultFormat: "md",
  defaultTitle: "Untitled Note",
  maxFileBytes: 1_000_000,
  maxBatchBytes: 5_000_000,
} as const;
export const noteFileAccept = noteFileFormats
  .map((format) => `.${format.type}`)
  .join(",") + ",.yaml,.yml";
export const saveConfirmationDuration = 1800;

export const markdownGuide = [
  ["--- on the first line", "YAML attributes"],
  ["**bold** or __bold__", "Bold"],
  ["*italic* or _italic_", "Italic"],
  ["***bold italic***", "Bold + italic"],
  ["~~old~~", "Strikethrough"],
  ["==important==", "Highlight"],
  ["`value`", "Inline code"],
  ["> + Space", "Quote"],
  ["``` + Space", "Code block"],
  ["# / ## / ### + Space", "Headings 1–3"],
  ["- / * / + + Space", "Bullet list"],
  ["1. + Space", "Numbered list"],
  ["[ ] / [x] + Space", "Task list"],
  ["[text](https://…)", "Link"],
];

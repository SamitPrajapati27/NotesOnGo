import { ReactNode, Dispatch, SetStateAction } from "react";
import type { Descendant } from "slate";

//Buttons Types//
export type ButtonObject = {
  icon?: string;
  text?: string;
  action?: () => void;
  tooltip?: string;
  type?: 'normal' | 'last' | 'dropdown' | 'dropdown-open';
  position?: 'up' | 'down' | 'left' | 'right';
  extra?: string;
  fullWidth?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  feedback?: "saved" | "unsaved";
  htmlType?: "button" | "submit";
};

//Settings//
export type SettingData = {
  appearance: import("@anish-thapa4/forma").Appearance;
  font: import("../scripts/noteFonts").NoteFont;
  spacing: number;
  toolTip: boolean;
  markdownShortcuts: boolean;
  markdownPaste: boolean;
}
export type SettingState = {
  settings: SettingData;
  setSettings: Dispatch<SetStateAction<SettingData>>;
};

//Other//
export type PopupProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  wide?: boolean;
};

export type NoteData = {
  id: string;
  title: string;
  data: Descendant[];
  starred?: boolean;
  createdAt: string;
  updatedAt: string;
  font?: SettingData["font"];
}

export type shortcutData = {
  shortcut: string;
  action: string;
};

export type fileData = {
  fileName: string;
  fileType: "md" | "txt" | "json";
}

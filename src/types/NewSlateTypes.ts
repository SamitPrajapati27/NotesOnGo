import type { CSSProperties } from "react";
import type { BaseEditor } from "slate";
import type { ReactEditor } from "slate-react";

export type CustomElement = {
  type: "summary" | "paragraph" | "heading-one" | "heading-two" | "heading-three"
    | "numbered-list" | "bulleted-list" | "letter-list" | "task-list"
    | "table" | "table-row" | "table-cell"
    | "task-item" | "list-item" | "link" | "icon";
  icon?: import("../scripts/noteIcons").NoteIcon;
  url?: string;
  children: (CustomElement | CustomText)[];
  checked?: boolean;
  frontMatter?: true;
  rowSpan?: number;
  colSpan?: number;
  covered?: true;
  indent?: number;
  align?: CSSProperties["textAlign"];
};

export type CustomText = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  heading?: boolean;
};

declare module "slate" {
  interface CustomTypes {
    Editor: BaseEditor & ReactEditor;
    Element: CustomElement;
    Text: CustomText;
  }
}

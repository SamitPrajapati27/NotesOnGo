"use client";
import { Button, Dialog, Dropdown, Icon, type IconName } from "@anish-thapa4/forma";
import { Editor, Element, Transforms } from "slate";
import { useSlate, ReactEditor } from "slate-react";
import type { PopupController } from "@/src/scripts/setup";
import InsertIcon from "./InsertIcon";
import { HistoryEditor } from "slate-history";
import { Icon as MaterialIcon } from "@iconify/react";
import { linkAtSelection } from "@/src/scripts/links";
import { noteIcons, type NoteIcon } from "@/src/scripts/noteIcons";
import { noteFonts, fontName } from "@/src/scripts/noteFonts";
import { acrossCells, currentTable, editTable } from "@/src/scripts/tables";
import {
  isMarkActive,
  toggleMark,
  clearFormat,
  changeIndent,
  toggleBlock,
  LIST_TYPES,
} from "@/src/scripts/formatting";
import type { SettingData } from "@/src/types/BasicTypes";

const styles = {
  Summary: "summary",
  Paragraph: "paragraph",
  "Heading 1": "heading-one",
  "Heading 2": "heading-two",
  "Heading 3": "heading-three",
  Bullets: "bulleted-list",
  Numbers: "numbered-list",
  Checklist: "task-list",
} as const;
const styleNames = Object.keys(styles) as (keyof typeof styles)[];
const marks = [
  ["bold", "lucide:letter-b", "Bold"],
  ["italic", "lucide:italic", "Italic"],
  ["underline", "lucide:underline", "Underline"],
] as const;
const sizes = ["2 columns", "3 columns", "4 columns"] as const;
const commands = ["Add row", "Add column", "Remove table"] as const;

export default function Toolbar({
  font,
  onFontChange,
  onLink,
  icons,
}: {
  font: SettingData["font"];
  onFontChange: (font: SettingData["font"]) => void;
  onLink: () => void;
  icons: PopupController;
}) {
  const editor = useSlate();
  const history = HistoryEditor.isHistoryEditor(editor) ? editor : null;
  const table = currentTable(editor)?.[0];
  const inTable = Boolean(table);
  const block = Editor.above<Element>(editor, {
    match: (node) =>
      Element.isElement(node) &&
      (LIST_TYPES.includes(node.type) || node.type === "summary" || node.type.startsWith("heading")),
  });
  const style = styleNames.find((name) => styles[name] === block?.[0].type) ?? "Paragraph";

  function ensureSelection() {
    if (!editor.selection) Transforms.select(editor, Editor.start(editor, []));
  }

  function run(action: () => void) {
    ensureSelection();
    action();
    // Forma restores focus to its trigger after choosing an option.
    requestAnimationFrame(() => ReactEditor.focus(editor));
  }

  function tool(label: string, icon: IconName, action: () => void, pressed?: boolean, disabled = false) {
    return (
      <Button
        key={label}
        variant="icon"
        aria-label={label}
        aria-pressed={pressed}
        disabled={disabled}
        onClick={action}
      >
        <Icon name={icon} size={18} />
      </Button>
    );
  }

  return (
    <>
      <div
        className="toolbar-strip"
        onMouseDown={(event) => {
          if (!(event.target as HTMLElement).closest("button")) return;
          event.preventDefault();
          const selection = window.getSelection();
          if (selection?.anchorNode && ReactEditor.hasDOMNode(editor, selection.anchorNode)) {
            const range = ReactEditor.toSlateRange(editor, selection, {
              exactMatch: false,
              suppressThrow: true,
            });
            if (range) Transforms.select(editor, range);
          }
          ensureSelection();
        }}
      >
        <div role="toolbar" aria-label="Text formatting" className="format-tools">
          <div className="format-pickers">
            <div inert={inTable} className={inTable ? "opacity-50" : ""}>
              <Dropdown
                label="Text style"
                value={style}
                values={styleNames}
                onChange={(name) =>
                  run(() => {
                    if (style !== name) toggleBlock(editor, styles[name]);
                  })
                }
              />
            </div>
            <Dropdown
              label="Note font"
              value={fontName(font)}
              values={noteFonts}
              onChange={(next) => run(() => onFontChange(next))}
            />
            <Dropdown
              label="Table"
              value="Table"
              values={table?.frontMatter ? ["Add row","Remove table"] : inTable ? commands : sizes}
              onChange={(item) =>
                run(() => {
                  if (item === "Add row") editTable(editor, "row");
                  else if (item === "Add column") editTable(editor, "column");
                  else if (item === "Remove table") editTable(editor, "remove");
                  else editTable(editor, "insert", parseInt(item, 10));
                })
              }
            />
          </div>
          <div className="format-icons">
            {marks.map(([mark, icon, label]) =>
              tool(label, icon, () => run(() => toggleMark(editor, mark)), isMarkActive(editor, mark)),
            )}
            {tool("Insert link", "lucide:link", onLink, undefined, acrossCells(editor))}
            <Button
              variant="icon"
              aria-label="Insert icon"
              onClick={() => {
                ensureSelection();
                icons.open();
              }}
            >
              <InsertIcon />
            </Button>
            {(["decrease", "increase"] as const).map((direction) => (
              <Button
                key={direction}
                variant="icon"
                disabled={inTable}
                aria-label={direction === "increase" ? "Increase indent" : "Decrease indent"}
                onClick={() => run(() => changeIndent(editor, direction))}
              >
                <MaterialIcon
                  icon={"material-symbols:format-indent-" + direction + "-rounded"}
                  width={20}
                />
              </Button>
            ))}
            {tool("Clear formatting", "lucide:rotate-ccw", () => run(() => clearFormat(editor)))}
          </div>
        </div>
        <div role="toolbar" aria-label="Edit history" className="history-tools">
          {tool(
            "Undo",
            "lucide:undo-2",
            () => run(() => history?.undo()),
            undefined,
            !history?.history.undos.length,
          )}
          {tool(
            "Redo",
            "lucide:redo-2",
            () => run(() => history?.redo()),
            undefined,
            !history?.history.redos.length,
          )}
        </div>
      </div>
      {icons.isOpen && (
        <Dialog title="Insert icon" close={icons.close}>
          <div className="icon-picker">
            {(Object.keys(noteIcons) as NoteIcon[]).map((icon) => (
              <Button
                variant="icon"
                aria-label={icon}
                key={icon}
                onClick={() => {
                  icons.close();
                  run(() => {
                    Transforms.collapse(editor, { edge: "end" });
                    const link = linkAtSelection(editor);
                    if (link) {
                      const after = Editor.after(editor, link[1]);
                      if (after) Transforms.select(editor, after);
                    }
                    Transforms.insertNodes(editor, { type: "icon", icon, children: [{ text: "" }] });
                    Transforms.move(editor);
                  });
                }}
              >
                <Icon name={noteIcons[icon]} size={20} />
              </Button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}

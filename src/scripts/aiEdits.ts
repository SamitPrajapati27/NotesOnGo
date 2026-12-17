import { Editor, Element, Range, Transforms, type Descendant } from "slate";
import { HistoryEditor } from "slate-history";
import type { Task } from "./nano.ts";
import { plainText } from "./exporting.ts";

/** Snapshot only the current selection, or the full note when there is no selection. */
export function aiSource(editor: Editor) {
  const selection = editor.selection && Range.isExpanded(editor.selection) ? editor.selection : null;
  const nodes = selection ? editor.getFragment() : editor.children;
  const text = nodes
    .map((node) => plainText(node))
    .join("\n")
    .trim();
  // Replacing across block boundaries can merge lists or break table cells.
  const canReplace =
    selection &&
    nodes.length === 1 &&
    Element.isElement(nodes[0]) &&
    ["paragraph", "summary", "heading-one", "heading-two", "heading-three"].includes(nodes[0].type) &&
    nodes[0].children.every((child) => "text" in child);
  return {
    text,
    selected: Boolean(selection),
    replaceRange: canReplace ? structuredClone(selection) : null,
  };
}

/** Append plain Slate nodes so generated markup never executes and Undo removes the whole suggestion. */
export function appendSuggestion(editor: Editor, task: Task, result: string) {
  const lines = result.trim().split(/\r?\n/);
  const blocks: Descendant[] =
    task === "Summarize"
      ? [{ type: "summary", children: [{ text: lines.join("\n") }] }]
      : task === "Action items"
        ? [
            {
              type: "task-list",
              children: lines
                .filter((line) => line.trim())
                .map((line) => ({
                  type: "task-item",
                  checked: false,
                  children: [{ text: line.replace(/^\s*(?:[-*•]|\d+[.)])?\s*(?:\[ \]\s*)?/, "") }],
                })),
            },
          ]
        : lines.map((text) => ({ type: "paragraph", children: [{ text }] }));
  const insert = () =>
    Transforms.insertNodes(editor, blocks, { at: [editor.children.length], select: true });
  if (HistoryEditor.isHistoryEditor(editor)) HistoryEditor.withNewBatch(editor, insert);
  else insert();
}

export function replaceSuggestion(editor: Editor, range: Range, result: string) {
  const original = Editor.string(editor, range);
  const leading = original.match(/^\s*/)?.[0] ?? "";
  const trailing = original.match(/\s*$/)?.[0] ?? "";
  const replace = () => Transforms.insertText(editor, leading + result.trim() + trailing, { at: range });
  if (HistoryEditor.isHistoryEditor(editor)) HistoryEditor.withNewBatch(editor, replace);
  else replace();
}

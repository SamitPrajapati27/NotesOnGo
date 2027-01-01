import { Editor, Element, Range, Transforms } from "slate";
import { HistoryEditor } from "slate-history";
import { toggleBlock, toggleMark, type Mark } from "./formatting.ts";

type KeyEvent = Pick<React.KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "preventDefault">;

/** Handle formatting, history, heading breaks, and exits from empty list or task items. */
export function handleKeyDown(event: KeyEvent, editor: Editor) {
  if (!editor.selection) return;
  if ((event.metaKey || event.ctrlKey) && !event.altKey) {
    const key = event.key.toLowerCase();
    const bindings: Record<string, Mark> = event.shiftKey
      ? { x: "strike", h: "highlight" }
      : { b: "bold", i: "italic", u: "underline", e: "code" };
    const mark = bindings[key];
    if (mark) { event.preventDefault(); toggleMark(editor, mark); return; }
    if (HistoryEditor.isHistoryEditor(editor) && (key === "z" || key === "y")) {
      event.preventDefault();
      if (key === "y" || event.shiftKey) HistoryEditor.redo(editor);
      else HistoryEditor.undo(editor);
      return;
    }
  }
  if (event.key !== "Backspace" && event.key !== "Enter") return;
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const [match] = Editor.nodes(editor, {
    match: (node) => Element.isElement(node) && !editor.isInline(node), mode: "lowest",
  });
  if (!match || !Element.isElement(match[0])) return;
  const [node, path] = match;
  if (event.shiftKey) {
    if (event.key === "Enter" && node.type === "code-block") {
      event.preventDefault();
      Transforms.insertText(editor, "\n");
    }
    return;
  }
  const item = node.type === "list-item" || node.type === "task-item";
  if (item && Range.isCollapsed(editor.selection) && Editor.string(editor, path) === "") {
    event.preventDefault();
    toggleBlock(editor, "paragraph");
    return;
  }
  if (event.key === "Enter" && node.type === "code-block" && !Editor.isEnd(editor, editor.selection.focus, path)) {
    event.preventDefault();
    Transforms.insertText(editor, "\n");
    return;
  }
  if (event.key === "Enter" && (node.type.startsWith("heading-") || ["quote", "code-block", "summary", "task-item"].includes(node.type))) {
    event.preventDefault();
    /** Split at the cursor so text after it moves into the new paragraph or unchecked task. */
    const split = () => Editor.withoutNormalizing(editor, () => {
      Editor.insertBreak(editor);
      if (node.language) Transforms.unsetNodes(editor, "language");
      Transforms.setNodes(editor, node.type === "task-item" ? { checked: false } : { type: "paragraph" }, {
        match: (candidate) => Element.isElement(candidate) && !editor.isInline(candidate), mode: "lowest",
      });
    });
    if (HistoryEditor.isHistoryEditor(editor)) HistoryEditor.withNewBatch(editor, split);
    else split();
  }
}

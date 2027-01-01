import { Editor, Element, Range, Transforms } from "slate";
import { HistoryEditor } from "slate-history";
import { isDocument } from "./dataBase.ts";
import { parseMarkdown } from "./importing.ts";
import { acrossCells, currentTable } from "./tables.ts";
import { linkAtSelection } from "./links.ts";

/** Leave ordinary text and internal Slate copies to the normal clipboard handler. */
export function pasteMarkdown(editor: Editor, clipboard: Pick<DataTransfer, "getData">) {
  if (!editor.selection || acrossCells(editor) || linkAtSelection(editor)) return false;
  if (clipboard.getData("application/x-slate-fragment") ||
      clipboard.getData("text/html").includes("data-slate-fragment=")) return false;
  const source = clipboard.getData("text/markdown") || clipboard.getData("text/plain");
  if (!source) return false;
  const block = editor.children[editor.selection.anchor.path[0]];
  if (Element.isElement(block) && block.type === "code-block") {
    Transforms.insertText(editor, source.replace(/\r\n?/g, "\n"));
    return true;
  }
  // Slate normally splits on every newline, which would split the table cell itself.
  if (currentTable(editor) && /[\r\n]/.test(source)) {
    editor.insertText(source);
    return true;
  }
  if (source.length > 1_000_000) return false;
  let blocks;
  try {
    blocks = parseMarkdown(source);
    if (!isDocument(blocks)) return false;
  } catch {
    return false;
  }
  const formatted = blocks.some(node => node.type !== "paragraph" ||
    node.children.some(child => "type" in child || child.bold || child.italic ||
      child.underline || child.strike || child.code || child.highlight));
  if (!formatted) return false;
  const inline = blocks.length === 1 && blocks[0].type === "paragraph";
  if (currentTable(editor) && !inline) return false;

  const previousMarks = Editor.marks(editor);
  const insert = () => {
    Editor.withoutNormalizing(editor, () => {
      if (editor.selection && Range.isExpanded(editor.selection)) editor.deleteFragment();
      if (!editor.selection) return;
      if (inline) {
        Transforms.insertNodes(editor, blocks[0].children, { select: true });
        return;
      }
      // Keep whole tables, lists and headings at the root even in the middle of a paragraph.
      const point = editor.selection.anchor;
      let index = point.path[0];
      const atStart = Editor.isStart(editor, point, [index]);
      const atEnd = Editor.isEnd(editor, point, [index]);
      if (atStart && atEnd) Transforms.removeNodes(editor, { at: [index] });
      else if (!atStart) {
        if (!atEnd) Transforms.splitNodes(editor, { match: (_, path) => path.length === 1 });
        index++;
      }
      Transforms.insertNodes(editor, blocks, { at: [index], select: true });
    });
    if (inline) {
      if (linkAtSelection(editor)) Transforms.move(editor, { unit: "offset" });
      editor.marks = previousMarks;
    }
  };
  if (HistoryEditor.isHistoryEditor(editor)) HistoryEditor.withNewBatch(editor, insert);
  else insert();
  return true;
}

"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { Editable } from "slate-react";
import { renderLeaf, RenderElement } from "@/src/scripts/engine";
import { Node, Descendant, createEditor, Editor, Range, Transforms } from "slate";
import { fontFamily } from "@/src/scripts/noteFonts";
import { noteStats } from "@/src/scripts/noteStats";
import { moveCell, withTables, tableContext, acrossCells } from "@/src/scripts/tables";
import { Slate, withReact, ReactEditor } from "slate-react";
import { withHistory } from "slate-history";
import { insertLink, linkAtSelection, removeLink, withLinks } from "@/src/scripts/links";
import { pasteMarkdown } from "@/src/scripts/markdownPaste";
import { withMarkdownShortcuts } from "@/src/scripts/markdownShortcuts";
import LinkDialog from "./LinkDialog";
import { reportError } from "@/src/scripts/errors";
import { handleKeyDown } from "@/src/scripts/hotkeys";
import type { SettingData } from "@/src/types/BasicTypes";
import Toolbar from "./Toolbar";
import LocalAI from "./LocalAI";
import NoteTimestamp from "./NoteTimestamp";
import EditorMenu, { type MenuTarget } from "./EditorMenu";
import { usePopup, type PopupController } from "@/src/scripts/setup";
type TextEditorProps = {
  initialValue: Descendant[];
  createdAt: string;
  updatedAt: string;
  localAI: PopupController;
  markdownShortcuts?: boolean;
  markdownPaste?: boolean;
  font: SettingData["font"];
  onFontChange: (font: SettingData["font"]) => void;
  onChange: (value: Descendant[]) => void;
};

/**
 * Create a Slate editor with history and links, and report document edits and word counts.
 */
export default function TextEditor({
  initialValue,
  createdAt,
  updatedAt,
  localAI,
  markdownShortcuts = true,
  markdownPaste = true,
  onChange,
  font,
  onFontChange,
}: TextEditorProps) {
  const [{ words, characters }, setStats] = useState(() => noteStats(initialValue));
  const plainPaste = useRef(false);
  const shortcutsEnabled = useRef(markdownShortcuts);
  useEffect(() => {
    shortcutsEnabled.current = markdownShortcuts;
  }, [markdownShortcuts]);
  // Keep one editor for the lifetime of this note, including React refreshes.
  // The plugin reads this ref only during text insertion.
  // eslint-disable-next-line react-hooks/refs
  const [editor] = useState(() => {
    const instance = withTables(withLinks(withHistory(withReact(createEditor()))));
    return withMarkdownShortcuts(
      instance,
      () => shortcutsEnabled.current && !ReactEditor.isComposing(instance),
    );
  });
  const icons = usePopup("Insert icon");
  const [menu, setMenu] = useState<MenuTarget | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  function showMenu(x: number, y: number) {
    if (editor.selection)
      setMenu({ x, y, selection: structuredClone(editor.selection), context: tableContext(editor) });
  }

  function contextMenu(event: React.MouseEvent<HTMLDivElement>) {
    if (event.shiftKey || !(event.target instanceof HTMLElement)) return;
    const cell = event.target.closest("td");
    if (cell) {
      const path = ReactEditor.findPath(editor, ReactEditor.toSlateNode(editor, cell));
      const range = editor.selection;
      const region = tableContext(editor)?.regions["Merge selection"];
      const selected = region
        ? region.parts.some((t) => t.cell === Node.get(editor, path))
        : range && Range.isExpanded(range) && Range.includes(range, path);
      if (!selected) {
        let at = Editor.start(editor, path);
        try {
          const point = ReactEditor.findEventRange(editor, event).focus;
          if (Range.includes(Editor.range(editor, path), point)) at = point;
        } catch {
          /* The padding around a cell has no text position. */
        }
        Transforms.select(editor, at);
      }
    } else {
      if (event.target.closest(".note-table")) return;
      try {
        const range = ReactEditor.findEventRange(editor, event);
        if (!editor.selection || !Range.includes(editor.selection, range))
          Transforms.select(editor, range);
      } catch {
        return;
      }
    }
    event.preventDefault();
    showMenu(event.clientX, event.clientY);
  }
  const [linkDraft, setLinkDraft] = useState<{
    selection: Range;
    text: string;
    url: string;
  } | null>(null);
  /**
   * Capture the editor selection and prepare the selected link or text for the link dialog.
   */
  function openLink() {
    if (acrossCells(editor)) return;
    const selection = editor.selection || {
      anchor: Editor.end(editor, []),
      focus: Editor.end(editor, []),
    };
    Transforms.select(editor, selection);
    const existing = linkAtSelection(editor);
    setLinkDraft({
      selection: structuredClone(selection),
      text: existing ? Node.string(existing[0]) : Editor.string(editor, selection),
      url: existing && "url" in existing[0] ? existing[0].url || "" : "",
    });
  }
  /**
   * Dismiss the link dialog and restore the saved selection and editor focus.
   */
  function closeLink() {
    if (linkDraft) Transforms.select(editor, linkDraft.selection);
    setLinkDraft(null);
    ReactEditor.focus(editor);
  }
  /**
   * Update the word count and notify the parent only for document-changing operations.
   */
  const handleEditorChange = (newValue: Descendant[]) => {
    if (!editor.operations.some((operation) => operation.type !== "set_selection")) return;
    setStats(noteStats(newValue));
    onChange(newValue);
  };

  return (
    <div className="mt-1 relative w-full max-w-240 min-w-0 flex flex-col flex-1 min-h-0 pb-3">
      <Slate editor={editor} initialValue={initialValue} onChange={handleEditorChange}>
        {menu && <EditorMenu target={menu} close={closeMenu} onIcon={icons.open} onLink={openLink} />}
        <Toolbar icons={icons} font={font} onFontChange={onFontChange} onLink={openLink} />
        {localAI.isOpen && <LocalAI close={localAI.close} />}
        {linkDraft && (
          <LinkDialog
            initialText={linkDraft.text}
            initialUrl={linkDraft.url}
            onClose={closeLink}
            onApply={(text, url) => {
              insertLink(editor, linkDraft.selection, text, url);
              setLinkDraft(null);
              ReactEditor.focus(editor);
            }}
            onRemove={
              linkDraft.url
                ? () => {
                    removeLink(editor, linkDraft.selection);
                    setLinkDraft(null);
                    ReactEditor.focus(editor);
                  }
                : undefined
            }
          />
        )}
        <div className="paper flex flex-col flex-1 min-h-56 w-full border border-primary-border overflow-hidden">
          <Editable
            style={{ fontFamily: fontFamily(font) }}
            renderLeaf={renderLeaf}
            onContextMenu={contextMenu}
            onMouseDown={(event) => {
              if (event.button === 2 && editor.selection && Range.isExpanded(editor.selection))
                event.preventDefault();
            }}
            renderElement={(props) => (
              <RenderElement
                {...props}
                onEditLink={openLink}
                onTableMenu={(button, table) => {
                  const path = ReactEditor.findPath(editor, table);
                  if (tableContext(editor)?.table !== table)
                    Transforms.select(editor, Editor.start(editor, path));
                  const box = button.getBoundingClientRect();
                  showMenu(box.right, box.bottom + 4);
                }}
              />
            )}
            onPaste={(event) => {
              if (!markdownPaste || plainPaste.current || ReactEditor.isComposing(editor)) return;
              // A paste can arrive before Slate has processed the last selectionchange.
              const selection = window.getSelection();
              if (selection?.anchorNode && ReactEditor.hasDOMNode(editor, selection.anchorNode)) {
                const range = ReactEditor.toSlateRange(editor, selection, {
                  exactMatch: false,
                  suppressThrow: true,
                });
                if (range) Transforms.select(editor, range);
              }
              if (pasteMarkdown(editor, event.clipboardData)) event.preventDefault();
            }}
            onKeyUp={() => { plainPaste.current = false; }}
            onBlur={() => { plainPaste.current = false; }}
            onKeyDown={(event) => {
              plainPaste.current = (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "v";
              if (event.nativeEvent.isComposing) return;
              try {
                if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
                  event.preventDefault();
                  openLink();
                  return;
                }
                if (event.key === "Tab" && moveCell(editor, event.shiftKey)) {
                  event.preventDefault();
                  return;
                }
                handleKeyDown(event, editor);
              } catch (error) {
                event.preventDefault();
                reportError(error, "Editor error");
              }
            }}
            aria-label="Note content"
            placeholder="Start typing…"
            renderPlaceholder={({ attributes, children }) => (
              <span
                {...attributes}
                style={{ ...attributes.style, top: "1.5rem", left: "1rem", width: "calc(100% - 2rem)" }}
              >
                {children}
              </span>
            )}
            className="text-editor flex-1 min-h-0 overflow-y-auto [overflow-wrap:anywhere] px-4 sm:px-10 py-6"
          />
          <footer className="flex justify-end items-center gap-3 px-4 py-2 text-xs tabular-nums text-muted-foreground border-t border-primary-border">
            <NoteTimestamp createdAt={createdAt} updatedAt={updatedAt} />
            <span>
              {words} {words === 1 ? "word" : "words"}
            </span>
            <span>
              {characters} {characters === 1 ? "character" : "characters"}
            </span>
          </footer>
        </div>
      </Slate>
    </div>
  );
}

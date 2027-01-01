"use client";
import { Accordion, Badge } from "@anish-thapa4/forma";
import { shortcuts, markdownGuide } from "@/src/scripts/setup";
import Logo from "../MTComps/Logo";

function Guide({ rows }: { rows: readonly (readonly string[])[] }) {
  return (
    <dl className="note-guide">
      {rows.map(([keys, action]) => (
        <div key={action}>
          <dt>{action}</dt>
          <dd>
            <kbd>{keys}</kbd>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function Info({ markdownShortcuts = true }: { markdownShortcuts?: boolean }) {
  return (
    <div>
      <div className="flex gap-3 items-center mb-4">
        <Logo size={46} />
        <div>
          <h3>Notes on Go</h3>
          <p>Notes are saved in this browser.</p>
        </div>
      </div>
      <Accordion
        items={[
          {
            title: "Keyboard shortcuts",
            content: <Guide rows={shortcuts.map((s) => [s.shortcut, s.action])} />,
          },
          {
            title: "Markdown shortcuts",
            content: (
              <>
                <Badge>{markdownShortcuts ? "Enabled" : "Disabled"}</Badge>
                <p className="my-3">Change shortcuts in Settings. Undo restores the original markers.</p>
                <Guide rows={markdownGuide} />
                <p className="mt-3">
                  Paste Markdown to format headings, quotes, fenced code, tables and lists.
                  Turn off Format Markdown on paste in Settings to keep the markers.
                  Use Shift + Enter for a new line inside a code block.
                </p>
              </>
            ),
          },
          {
            title: "Formatting and tables",
            content: (
              <div className="grid gap-3">
                <p>Choose a heading or list in Text style. Choose Paragraph to return to normal text.</p>
                <p>
                  Open Table to insert a grid. Right-click a cell or tap the three dots beside the table
                  to edit rows and columns, merge or split cells, or leave the table. Drag across cells
                  to merge a rectangle. Undo and Redo also work on tables.
                </p>
                <p>
                  Choose the smiley button to insert an icon. JSON keeps icons editable. Text and
                  Markdown use labels.
                </p>
                <Guide
                  rows={[
                    ["Tab / Enter", "Next cell"],
                    ["Shift + Tab", "Previous cell"],
                  ]}
                />
              </div>
            ),
          },
          {
            title: "Gemini Nano",
            content: (
              <div className="grid gap-3">
                <p>
                  Gemini Nano runs on your device in supported desktop versions of Chrome. Chrome may
                  download several gigabytes on first use. Your note stays on this device.
                </p>
                <p>
                  Select a passage or use the full note. Summarize inserts an editable Summary section.
                  Clean up can replace selected text. Action items creates a checklist. Ask answers
                  questions about your note. Review replies for mistakes before inserting them.
                </p>
                <p>
                  Tokens are pieces of text. The total is the session capacity. Instructions, note text
                  and the reply use that space. Each request starts fresh. If a note is too long, select
                  a shorter passage.
                </p>
              </div>
            ),
          },
          {
            title: "Saving and backups",
            content: (
              <p>
                With Auto Save off, choose Save from the three-dot menu before closing the page. Export
                as JSON for a complete backup, or use Markdown or plain text to share a note.
              </p>
            ),
          },
        ]}
      />
    </div>
  );
}

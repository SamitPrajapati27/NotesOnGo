import { Button, Dropdown, Icon } from "@anish-thapa4/forma";
import TextBox from "../MTComps/TextBox";
import { useState } from "react";
import type { NoteData, fileData } from "@/src/types/BasicTypes";
import { reportError } from "@/src/scripts/errors";
import { downloadNote, serializeNote } from "@/src/scripts/exporting";
import { noteFileFormats, noteFileConfig } from "@/src/scripts/setup";

/** Download the active note in the selected format. */
export default function Export({ note }: { note: NoteData }) {
  const [filename, setFilename] = useState(note.title || noteFileConfig.defaultTitle);
  const [fileType, setFileType] = useState<fileData["fileType"]>(noteFileConfig.defaultFormat);
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-5">
      <div className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="export-name" className="text-sm font-medium">
            File name
          </label>
          <div className="flex items-center overflow-hidden rounded-lg border border-primary-border bg-secondary-bg focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
            <TextBox
              id="export-name"
              className="h-11 min-w-0 flex-1 !border-0 !px-3 focus:outline-none! "
              value={filename}
              onChange={(event) => {
                setFilename(event.target.value);
                setMessage("");
              }}
            />
            <span className="shrink-0 border-l border-primary-border px-3 text-sm text-muted-foreground">
              .{fileType}
            </span>
          </div>
        </div>
        <Dropdown
          label="Format"
          values={noteFileFormats.map((format) => format.title)}
          value={noteFileFormats.find((format) => format.type === fileType)!.title}
          onChange={(title) => {
            setFileType(noteFileFormats.find((format) => format.title === title)!.type);
            setMessage("");
          }}
        />
        <Button
          variant="primary w-full"
          onClick={() => {
            try {
              downloadNote(note, filename, fileType);
              setMessage("Download started.");
            } catch (error) {
              setMessage("Download could not start. Please try again.");
              reportError(error, "Export failed");
            }
          }}
        >
          Download note
        </Button>
        <Button variant="w-full" onClick={async () => {
          try {
            await navigator.clipboard.writeText(serializeNote(note, fileType));
            setMessage("Copied to clipboard.");
          } catch {
            setMessage("Clipboard unavailable. You can still download the note.");
          }
        }}>
          <Icon name="lucide:copy" size={16} />
          Copy as {noteFileFormats.find(format => format.type === fileType)?.title}
        </Button>
      </div>
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}

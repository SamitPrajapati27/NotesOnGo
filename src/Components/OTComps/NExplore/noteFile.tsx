import { Button, Dialog, Icon } from "@anish-thapa4/forma";
import { useState } from "react";
import type { NoteData } from "@/src/types/BasicTypes";
import ActionsMenu from "../../MTComps/ActionsMenu";

type NoteFileProps = {
  data: NoteData;
  active: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
};

export default function NoteFile({ data, active, onSelect, onRename, onDelete }: NoteFileProps) {
  const title = data.title || "Untitled Note";
  return (
    <div
      data-note-file={data.id}
      className={`library-note flex items-center gap-1 p-1 pl-3 border bg-secondary-bg ${active ? "border-accent" : "border-primary-border"}`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "page" : undefined}
        className="flex items-center gap-2 min-w-0 flex-1 text-left"
        title={title}
      >
        <Icon name="lucide:file-text" size={17} className="shrink-0" />
        <span className="truncate">{title}</span>
      </button>
      <NoteActions data={data} onRename={onRename} onDelete={onDelete} />
    </div>
  );
}

export function NoteActions({
  data, onRename, onDelete, onDuplicate,
}: Pick<NoteFileProps, "data" | "onRename" | "onDelete"> & { onDuplicate?: () => void }) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const title = data.title || "Untitled Note";
  const close = () => setDialog(null);
  return (
    <>
      <ActionsMenu
        label={`Actions for ${title}`}
        actions={[
          ["Rename", "lucide:pencil", () => setDialog("rename")],
          ...(onDuplicate ? [["Duplicate", "lucide:copy", onDuplicate] as const] : []),
          ["Delete", "lucide:trash", () => setDialog("delete")],
        ]}
      />
      {dialog === "rename" && (
        <Dialog title="Rename note" close={close}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onRename(String(new FormData(event.currentTarget).get("title") ?? ""));
              close();
            }}
          >
            <input
              autoFocus
              name="title"
              className="field"
              aria-label="Note name"
              defaultValue={data.title}
              placeholder="Untitled Note"
            />
            <div className="flex gap-2 justify-end mt-5">
              <Button onClick={close}>Cancel</Button>
              <Button type="submit" variant="primary">
                Rename
              </Button>
            </div>
          </form>
        </Dialog>
      )}
      {dialog === "delete" && (
        <Dialog title="Delete note?" close={close}>
          <div role="alert" className="flex gap-3 items-start">
            <Icon name="lucide:trash" size={20} className="shrink-0" />
            <p className="min-w-0 wrap-anywhere">
              “{title}” will be permanently deleted. This cannot be undone.
            </p>
          </div>
          <div className="flex gap-2 justify-end mt-5">
            <Button autoFocus onClick={close}>
              Cancel
            </Button>
            <Button
              variant="delete-note"
              onClick={() => {
                close();
                onDelete();
              }}
            >
              Delete note
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

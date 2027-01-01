"use client";
import { useMemo, useState } from "react";
import {
  Action, Button, Dropdown, EmptyState, Icon, Pagination, SearchField,
} from "@anish-thapa4/forma";
import { createNote } from "@/src/scripts/dataBase";
import { importNoteFile } from "@/src/scripts/importing";
import { serializeNote } from "@/src/scripts/exporting";
import type { useNotes } from "@/src/scripts/saving";
import type { NoteData } from "@/src/types/BasicTypes";
import Logo from "./MTComps/Logo";
import { NoteActions } from "./OTComps/NExplore/noteFile";

const templates = [
  ["Daily journal", "journal", "## How I feel\n\nToday I feel…\n\n## Highlights\n\n- Best part of today\n- Something I learned\n\n## Tomorrow\n\nOne thing to look forward to…"],
  ["To-do list", "tasks", "## Today\n\n- [ ] First priority\n- [ ] Next task\n\n## Later\n\n- [ ] Follow up"],
  ["Meeting notes", "meeting", "**Attendees**\n\n## Agenda\n\n- Topic to discuss\n\n## Decisions\n\n- Key decision\n\n## Action items\n\n- [ ] Next step — owner and due date"],
  ["Brainstorm", "ideas", "## The question\n\nWhat are we trying to solve?\n\n## Ideas\n\n- First idea\n- Another approach\n\n## Next experiment\n\n- [ ] Test an idea"],
] as const;
const sorts = ["Last edited", "Date created", "Title A–Z"] as const;
const pageSize = 9;

function dateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  if (date.toDateString() === new Date().toDateString())
    return "Today, " + date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return date.toLocaleDateString([], { dateStyle: "medium" });
}

type StartProps = {
  library: ReturnType<typeof useNotes>;
  notes: NoteData[];
  onImport: () => void;
  onSettings: () => void;
  onInfo: () => void;
};

export default function StartPage({ library, notes, onImport, onSettings, onInfo }: StartProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<typeof sorts[number]>(sorts[0]);
  const [starred, setStarred] = useState(false);
  const [grid, setGrid] = useState(true);
  const [page, setPage] = useState(1);
  const [today] = useState(() => new Date());
  const hour = today.getHours();
  const search = query.trim().toLowerCase();
  const entries = useMemo(() => notes.map(note => ({
    note,
    title: note.title.trim() || "Untitled Note",
    text: serializeNote(note, "txt"),
  })), [notes]);
  const filtered = entries.filter(({ note, title, text }) =>
    (!starred || note.starred) && (!search || title.toLowerCase().includes(search) || text.toLowerCase().includes(search))
  ).sort((a,b) => {
    if (sort === "Title A–Z") return a.title.localeCompare(b.title, undefined, { numeric: true });
    const key = sort === "Date created" ? "createdAt" : "updatedAt";
    return b.note[key].localeCompare(a.note[key]);
  });
  const pages = Math.ceil(filtered.length / pageSize);
  const current = Math.min(page, pages || 1);
  const start = (current - 1) * pageSize;

  return (
    <div className="start-page forma-page">
      <header className="start-header">
        <div className="start-width">
          <div className="start-brand"><Logo size={35} />Notes on Go</div>
          <SearchField label="Search notes" placeholder="Search notes…" value={query}
            onChange={value => { setQuery(value); setPage(1); }} />
          <div className="forma-tools">
            <Button variant="icon" aria-label="Help" onClick={onInfo}>
              <Icon name="lucide:circle-question-mark" size={21} />
            </Button>
            <Button variant="icon" aria-label="Settings" onClick={onSettings}>
              <Icon name="lucide:settings" size={21} />
            </Button>
          </div>
        </div>
      </header>
      <div className="start-width start-content">
        {library.error && <p role="alert">{library.error}</p>}
        {library.dirty && <div className="flex gap-3 items-center" role="status">
          Unsaved changes <Button onClick={library.save}>Save all</Button>
        </div>}
        {!search && <>
          <section className="start-banner">
            <div className="start-date">
              <Icon name="lucide:calendar" size={16} />
              {today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </div>
            <h1>Good {hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}!</h1>
            <div className="start-actions">
              <Button variant="primary" onClick={library.create}><Icon name="lucide:plus" size={19} />New note</Button>
              <Button onClick={onImport}><Icon name="lucide:upload" size={17} />Import</Button>
            </div>
          </section>
          <section aria-labelledby="template-heading">
            <h2 id="template-heading">Quick start</h2>
            <div className="start-templates">
              {templates.map(([title, icon, body]) => (
                <Action key={title} tooltip={"Create " + title.toLowerCase()} onClick={() => {
                  const name = icon === "journal" ? today.toLocaleDateString([], { dateStyle: "long" }) : title;
                  library.importNotes(importNoteFile(name + ".md", body));
                }}>
                  <span aria-hidden="true" className={"template-art " + icon} />
                  {title}
                  <Icon name="lucide:chevron-right" size={16} />
                </Action>
              ))}
            </div>
          </section>
        </>}
        <section aria-labelledby="library-heading">
          <div className="start-library-bar">
            <h2 id="library-heading">{search ? "Search results" : starred ? "Starred" : "My notes"}
              <span>{filtered.length}</span>
            </h2>
            <div className="start-controls">
              <Button variant="icon" aria-label="Show starred notes" aria-pressed={starred}
                onClick={() => { setStarred(!starred); setPage(1); }}>
                <Icon name="lucide:star" filled={starred} size={17} />
              </Button>
              <Dropdown label="Sort notes" values={sorts} value={sort}
                onChange={value => { setSort(value); setPage(1); }} />
              <div className="view-switch" role="group" aria-label="Note layout">
                <Button variant="icon" aria-label="Grid view" aria-pressed={grid} onClick={() => setGrid(true)}>
                  <Icon name="lucide:layout-grid" size={17} />
                </Button>
                <Button variant="icon" aria-label="List view" aria-pressed={!grid} onClick={() => setGrid(false)}>
                  <Icon name="lucide:list" size={18} />
                </Button>
              </div>
            </div>
          </div>
          {!filtered.length ? (
            <div className="library-empty">
              <EmptyState
                icon={<Icon name={search ? "lucide:search" : starred ? "lucide:star" : "lucide:notebook-pen" } size={26} />}
                title={search ? "No matching notes" : starred ? "No starred notes yet" : "No notes yet"}>
                {search ? "Try another title or phrase." : starred ? "Star a note to find it here." :
                  "Create a note or pick a template to get started."}
              </EmptyState>
            </div>
          ) : (
            <div className={grid ? "start-notes grid-view" : "start-notes"}>
              {filtered.slice(start, start + pageSize).map(({ note, title, text }) => (
                <article key={note.id}>
                  <button className="note-open" onClick={() => library.select(note.id)}>
                    <strong>{title}</strong>
                    <span>{text.trim().slice(0, 220) || "Empty note"}</span>
                    <time dateTime={note.updatedAt}>{dateLabel(note.updatedAt)}</time>
                  </button>
                  <div className="note-options">
                    <Button variant="icon" aria-label={(note.starred ? "Unstar " : "Star ") + title}
                      aria-pressed={!!note.starred} onClick={() => library.star(note.id)}>
                      <Icon name="lucide:star" filled={note.starred} size={16} />
                    </Button>
                    <NoteActions data={note} onRename={value => library.rename(note.id, value)}
                      onDelete={() => library.remove(note.id)}
                      onDuplicate={() => library.importNotes([{
                        ...createNote(), title: title + " (copy)", font: note.font, data: structuredClone(note.data),
                      }])} />
                  </div>
                </article>
              ))}
            </div>
          )}
          {pages > 1 && <Pagination page={current} total={pages} onChange={setPage} />}
        </section>
        <div className="start-storage"><Icon name="lucide:lock" size={14} />Notes are stored in this browser</div>
      </div>
    </div>
  );
}

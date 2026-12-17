"use client";
import Logo from "../../MTComps/Logo";
import NoteFile from "./noteFile";
import type { NoteData } from "@/src/types/BasicTypes";
import Spinner from "../../MTComps/Spinner";
import SearchBar from "./SearchBar";
import { useState, useDeferredValue, useMemo } from "react";
import { Button as FormaButton, EmptyState, Icon } from "@anish-thapa4/forma";
type SideBarProps = {
  setSideBar: React.Dispatch<React.SetStateAction<boolean>>;
  notes: NoteData[];
  activeNoteId: string;
  onCreate: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
};
/**
 * Filter notes by title and expose note actions.
 */
export default function SideBar({
  setSideBar,
  notes,
  activeNoteId,
  onCreate,
  onSelect,
  onRename,
  onDelete,
}: SideBarProps) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const searching = query !== deferredQuery;
  const visibleNotes = useMemo(
    () =>
      notes.filter((note) =>
        (note.title || "Untitled Note").toLowerCase().includes(deferredQuery.toLowerCase().trim()),
      ),
    [notes, deferredQuery],
  );
  return (
    <>
      <section
        aria-label="Notes library"
        className="w-[calc(100vw-3rem)] max-w-80 sm:w-80 lg:w-72 h-dvh gap-3 flex flex-col bg-primary-bg border border-primary-border rounded-r-2xl *:p-2"
      >
        <div className="flex items-center justify-between mt-1">
          <h1 className="flex items-center gap-2 text-xl">
            <Logo /> Notes on Go
          </h1>
          <FormaButton
            variant="icon shrink-0"
            aria-label="Close sidebar"
            onClick={() => setSideBar(false)}
          >
            <Icon name="lucide:panel-left" size={19} />
          </FormaButton>
        </div>

        <div className="search-area">
          <SearchBar query={query} onSearch={setQuery} />
        </div>

        <div className="flex-1 min-h-0 flex flex-col gap-2">
          <h2 className="items-start">Your notes</h2>
          <div
            aria-busy={searching}
            className="flex-1 min-h-0 flex flex-col w-full gap-2 overflow-y-auto"
          >
            {searching && <Spinner compact label="Searching notes…" />}
            {visibleNotes.map((note) => (
              <NoteFile
                key={note.id}
                data={note}
                active={note.id === activeNoteId}
                onSelect={() => {
                  onSelect(note.id);
                  setSideBar(false);
                }}
                onRename={(title) => onRename(note.id, title)}
                onDelete={() => onDelete(note.id)}
              />
            ))}
            {!searching && visibleNotes.length === 0 && (
              <EmptyState title="No matching notes">Try another search.</EmptyState>
            )}
          </div>
          <div className="pt-2 w-full shrink-0">
            <FormaButton
              variant="primary w-full"
              onClick={() => {
                setQuery("");
                onCreate();
                setSideBar(false);
              }}
            >
              New Note
            </FormaButton>
          </div>
        </div>
      </section>
    </>
  );
}

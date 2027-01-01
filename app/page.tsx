"use client";
import { Button as FormaButton, Icon } from "@anish-thapa4/forma";
import TextBox from "@/src/Components/MTComps/TextBox";
import Spinner from "@/src/Components/MTComps/Spinner";
import TextEditor from "@/src/Components/OTComps/TextEditor";
import Popup from "@/src/Components/MTComps/Popup";
import SideBar from "@/src/Components/OTComps/NExplore/Sidebar";
import Utility from "@/src/Components/OTComps/Utility";
import Setting from "@/src/Components/Popups/Setting";
import Button from "@/src/Components/MTComps/Button";
import Info from "@/src/Components/Popups/Info";
import Import from "@/src/Components/Popups/Import";
import Export from "@/src/Components/Popups/Export";
import ErrorBoundary from "@/src/Components/Errors/ErrorBoundary";
import NoteNotFound from "@/src/Components/Errors/NoteNotFound";
import StartPage from "@/src/Components/StartPage";
import { downloadNote } from "@/src/scripts/exporting";
import { useEffect, useRef, useState } from "react";
import { usePopup, useSettings } from "@/src/scripts/setup";
import { useNotes } from "@/src/scripts/saving";
/**
 * Compose the notes workspace, active document, sidebar, and application dialogs.
 */
export default function Home() {
  const infoPopup = usePopup("Info"),
    settingsPopup = usePopup("Settings"),
    exportPopup = usePopup("Export"),
    importPopup = usePopup("Import");
  const [isSideBar, setSideBar] = useState(false);
  const sidebar = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isSideBar) return;
    const trigger = opener.current?.querySelector<HTMLButtonElement>('[aria-label="Open sidebar"]');
    sidebar.current?.querySelector("button")?.focus({ preventScroll: true });
    return () => trigger?.focus({ preventScroll: true });
  }, [isSideBar]);
  const localAI = usePopup("Gemini Nano");
  const notes = useNotes();
  const activeNote = notes.collection?.notes.find((note) => note.id === notes.requested);
  const settings = useSettings();
  if (!notes.collection) {
    return (
      <main className="flex justify-center items-center size-full" role="status">
        <Spinner label="Loading your notes…" />
      </main>
    );
  }

  if (notes.requested && !activeNote) {
    return <NoteNotFound onHome={notes.home} />;
  }

  return (
    <main className="flex-1 relative overflow-x-hidden">
      {!activeNote ? (
        <StartPage
          library={notes}
          notes={notes.collection.notes}
          onImport={importPopup.open}
          onSettings={settingsPopup.open}
          onInfo={infoPopup.open}
        />
      ) : (
        <>
          {isSideBar && (
            <div
              aria-hidden="true"
              className="fixed inset-0 z-40 bg-black/15"
              onClick={() => setSideBar(false)}
            />
          )}
          <div
            ref={sidebar}
            onKeyDown={(event) => {
              if (
                event.key === "Escape" &&
                !event.defaultPrevented &&
                !event.currentTarget.querySelector("dialog[open], :popover-open")
              )
                setSideBar(false);
            }}
            inert={!isSideBar}
            aria-hidden={!isSideBar}
            className={`fixed inset-y-0 left-0 z-50 transition-transform duration-500 ease-in-out motion-reduce:transition-none ${isSideBar ? "translate-x-0" : "-translate-x-full"}`}
          >
            <SideBar
              setSideBar={setSideBar}
              notes={notes.collection.notes}
              activeNoteId={activeNote.id}
              onCreate={notes.create}
              onSelect={notes.select}
              onRename={notes.rename}
              onDelete={notes.remove}
            />
          </div>
          <section
            inert={isSideBar}
            className="notes-workspace relative z-0 h-dvh flex flex-col items-center gap-2 px-3 sm:px-4 pt-2"
          >
            <header className="notes-header">
              <div ref={opener} className="flex items-center gap-2">
                <FormaButton variant="icon" aria-label="Home" onClick={notes.home}>
                  <Icon name="lucide:house" size={19} />
                </FormaButton>
                <FormaButton variant="icon" aria-label="Open sidebar" onClick={() => setSideBar(true)}>
                  <Icon name="lucide:panel-left" size={19} />
                </FormaButton>
                <FormaButton
                  variant="nano-trigger"
                  aria-label="Gemini Nano"
                  aria-haspopup="dialog"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={localAI.open}
                >
                  <Icon name="lucide:sparkles" size={17} />
                  <span>Gemini Nano</span>
                </FormaButton>
              </div>
              <div className="note-title min-w-0 h-10">
                <TextBox
                  type="text"
                  className="w-full h-full appearance-none px-2 text-center"
                  aria-label="Note title"
                  value={activeNote.title}
                  onChange={(e) => {
                    notes.rename(activeNote.id, e.target.value);
                  }}
                  placeholder="Untitled Note"
                />
              </div>
              <div className="relative z-[60] shrink-0">
                <Utility
                  key={activeNote.id}
                  setSettingsPopup={settingsPopup}
                  setInfoPopup={infoPopup}
                  setExportPopup={exportPopup}
                  setImportPopup={importPopup}
                  onSave={notes.save}
                  autosave={notes.autosave}
                  dirty={notes.dirty}
                  onToggleAutosave={notes.toggleAutosave}
                />
              </div>
            </header>
            {notes.error && (
              <p className="px-3 mt-2 text-sm" role="alert">
                {notes.error}
              </p>
            )}
            <ErrorBoundary
              key={activeNote.id}
              label="Editor"
              recovery={
                <Button
                  text="Export note backup"
                  action={() => downloadNote(activeNote, activeNote.title, "json")}
                />
              }
            >
              <TextEditor
                markdownShortcuts={settings.settings.markdownShortcuts}
                markdownPaste={settings.settings.markdownPaste}
                key={activeNote.id}
                initialValue={activeNote.data}
                createdAt={activeNote.createdAt}
                updatedAt={activeNote.updatedAt}
                localAI={localAI}
                font={activeNote.font || "Default"}
                onFontChange={(font) => notes.setFont(activeNote.id, font)}
                onChange={(data) => notes.edit(activeNote.id, data)}
              />
            </ErrorBoundary>
          </section>
          <Popup isOpen={exportPopup.isOpen} onClose={exportPopup.close} title={exportPopup.title}>
            <Export key={activeNote.id} note={activeNote} />
          </Popup>
        </>
      )}
      <Popup isOpen={infoPopup.isOpen} onClose={infoPopup.close} title={infoPopup.title}>
        <Info markdownShortcuts={settings.settings.markdownShortcuts} />
      </Popup>
      <Popup isOpen={settingsPopup.isOpen} onClose={settingsPopup.close} title={settingsPopup.title}>
        {!settings.saved && <p role="status">Preferences are kept in this tab only.</p>}
        <Setting settings={settings.settings} setSettings={settings.setSettings} />
      </Popup>
      <Popup isOpen={importPopup.isOpen} onClose={importPopup.close} title={importPopup.title}>
        <Import
          onImport={(imported) => {
            notes.importNotes(imported);
            importPopup.close();
          }}
        />
      </Popup>
    </main>
  );
}

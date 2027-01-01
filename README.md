# Notes on Go

A browser-based rich-text notes app built with Next.js, React, TypeScript,
Tailwind CSS, and Slate.

## Run locally

Use Node.js 22.6+ and npm so both the application and the existing TypeScript-stripping test command can run. No database server, account, or environment variables are required for the current implementation.


```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

For a production server, run `npm run build` followed by `npm start`. The build downloads Google Fonts and needs network access.

## What the website does

Notes on Go is a personal workspace for rich text, tables, checklists, links and 36 inline icons. The footer shows word and character counts alongside the creation or last edit time. Open Settings from the three-dot menu to choose the design, fonts, accent and motion preferences.

## Gemini Nano

Open **Gemini Nano** next to the sidebar button. Select a passage first to limit the input, or leave the selection empty to use the whole note. Summarize, clean up writing, extract action items as a checklist, or ask a question. Responses are in English. Review the suggestion before appending it. Choose **Insert summary** to append an editable Summary section. Press Enter to continue in a paragraph. Clean up can also replace selected text within one paragraph, summary or heading. Use Undo to revert an applied suggestion.

This feature uses the [Chrome Prompt API](https://developer.chrome.com/docs/ai/prompt-api) with Gemini Nano on supported desktops. Chrome may need to download the model on first use. There is no cloud fallback or API key. Notes and generated suggestions stay on device. To move a note between browsers, export it as JSON and import it in the other browser.

## Multiple notes

The base URL opens the note library. Search titles and contents, star notes,
sort by title or date, switch between grid and list views, or duplicate a note.
Start blank, import files, or choose the journal, to-do, meeting or brainstorm template.
Use Home in the editor to return to the library. The sidebar also supports
creating, switching, searching, renaming and deleting notes. Each note
keeps its own title, font and formatted document. Auto Save starts enabled.
With it off, changes stay in memory until you choose Save in the three-dot menu or turn Auto Save back on.
A dot indicates unsaved changes. Deleting the last note creates a blank document.

The editor offers the default body font, six Forma fonts, IBM Plex Serif and Gamja Flower.
Older notes saved with Elegant or Fun keep their original typeface.

Forma stores notes and settings in separate localStorage records under `forma:notes-on-go:v1:notes`
and `forma:notes-on-go:v1:preferences`. Existing records are migrated on load.
Storage is specific to the browser profile and site origin. Clearing site data removes notes.
If another tab changes the library, export local edits before reloading.

Use Export to copy or download the active note as Markdown (`.md`), plain text (`.txt`),
or JSON (`.json`). Markdown preserves headings, emphasis, lists, and checkboxes;
JSON includes the title, metadata, and full Slate document.

Open Import from the same three-dot menu. Select one or more
`.md`, `.txt`, or Notes on Go `.json` files, review the titles, and import them
as new notes. JSON exports preserve the full document; Markdown supports
headings, lists, tasks, emphasis, and links. Unsupported Markdown features
are kept as text. Imports never overwrite existing IDs. Files are limited to
1 MB each and 5 MB per batch; invalid batches add no notes.

Select text and use the toolbar link button or **⌘K / Ctrl+K** to insert a link.
With no selection, enter the display text as well as the address. Click a link
to edit or remove it; ⌘/Ctrl-click opens it in a new tab. Links persist with the
note and are included in Markdown and JSON exports.

Each note has a `/notes/[id]` address. Switching notes updates browser history
without leaving the workspace or losing in-memory drafts. Direct URLs and
reloads open that note, and Back/Forward switch notes. These URLs still use
this browser's local storage; they do not publish or sync notes. Missing IDs
show a recovery screen rather than silently opening a different note.

See [the implementation plan](docs/multiple-notes.md) for the storage model,
validation, and follow-up work.

## Editing tables

Right-click in a note to insert a table, icon, link or checklist. Shift-right-click keeps the browser menu. Select a cell and use the three dots beside the table or right-click the cell for row, column and merge actions. Drag across whole cells to merge a rectangle. Splitting keeps the combined text in the top-left cell. Undo restores the original contents immediately after a merge. JSON preserves merged cells. Markdown and text use blank slots for covered cells.

## Hotkeys and Markdown Format

The **Info** popup groups keyboard shortcuts, Markdown, tables, Gemini Nano and backups into expandable sections.

| Action | Hotkey |
| --- | --- |
| Bold | ⌘ / Ctrl + B |
| Italic | ⌘ / Ctrl + I |
| Underline | ⌘ / Ctrl + U |
| Insert or edit link | ⌘ / Ctrl + K |
| Undo | ⌘ / Ctrl + Z |
| Redo | ⌘ / Ctrl + Shift + Z |

Markdown shortcuts format text as you type. Complete inline markers, or press
Space after a block marker at the beginning of a line.

| Format | What to type |
| --- | --- |
| Bold | `**bold**` or `__bold__` |
| Italic | `*italic*` or `_italic_` |
| Bold and italic | `***bold italic***` |
| Headings 1–3 | `#`, `##`, or `###`, then Space |
| Bullet list | `-`, `*`, or `+`, then Space |
| Numbered list | `1.` or `1)`, then Space |
| Task list | `[ ]` or `[x]`, then Space |
| Link | `[text](https://example.com)` |
| Strikethrough | `~~old~~` |
| Highlight | `==important==` |
| Quote | `>`, then Space |
| Inline code | Wrap text in backticks |
| Code block | Three backticks, then Space |

Undo restores typed markers or removes a formatted paste in one step.
Paste Markdown directly into your note to format headings through level six,
quotes, code fences, tables, lists, tasks, links and inline marks.
Use ⌘ / Ctrl + Shift + V to paste plain text or disable **Format Markdown on paste**
in Settings. Shift + Enter adds a line inside a code block.

Toggle **Markdown shortcuts** or **Tooltips** in Settings. These preferences
persist alongside your appearance settings in the Forma preferences record.

## Checks

```sh
npm test              # Node 22.6+; uses experimental TypeScript stripping
npx tsc --noEmit
npm run lint
npm run build
```

The production build downloads Google Fonts and requires network access.

## UI controls

- Tooltips and dropdowns share rounded borders, theme colors, and an entrance animation, without shadows. Dropdowns close on outside click, focus leaving, or Escape. Tooltips respect the Settings toggle and appear for mouse hover or keyboard focus.
- `TextBox` is the shared field for titles, search, renaming, export filenames, and link text/addresses. It uses accent borders, hover, and focus styling.
- The rich-text editor keeps its theme background on hover and focus. Its placeholder and text share a padded writing area, with extra space above the first line.
- `Spinner` displays accessible loading feedback for startup, navigation, pending searches, and file imports, with a reduced-motion fallback.
- Import & Export separates its two workflows, offers format cards and a filename field for downloads, and previews imported note titles before adding them.
- Missing-note links show a recovery page with an Open my notes action that returns to the library.


`Toggle` supports `size="sm"`, `size="md"` (default), and `size="lg"`.
Autosave uses the small 36 × 20px track; the thumb keeps a 2px inset at each size.
Note rows and New Note fill the sidebar, which scrolls independently on short screens.

Shared buttons use the original neutral surfaces and accent hover colors,
keyboard focus rings, and highlights for active formatting and open menus.
The sidebar slides in and out. Motion respects reduced-motion settings. Auto Save is vertically
centered beside Save and Export; successful manual saves show a brief checkmark
without adding visible status text or shifting the layout.

The layout was checked at 390 × 844 (mobile), 768 × 1024 (tablet), and
1440 × 900 (desktop), including note widths, title alignment, toolbar wrapping,
autosave alignment, Save feedback, and export controls.

## How the code works

1. `app/layout.tsx` provides global styles, metadata, and the two Google Fonts. Both `/` and `/notes/[id]` render the workspace in `app/page.tsx`.
2. `useNotes()` in `src/scripts/saving.ts` loads and validates the localStorage collection after mounting. It resolves the requested note ID and exposes create, select, edit, rename, delete, import, and save commands.
3. `TextEditor` creates a Slate editor enhanced with React, undo/redo history, inline links, and typed Markdown shortcuts. Document changes go back to `useNotes`; selection-only changes do not trigger document saves. Switching notes remounts the editor for that note.
4. Toolbar commands call Slate transformations in `engine.tsx` and `links.ts`. Slate renderers turn stored elements and text marks into the visible document.
5. Collection changes update memory first. With autosave enabled, each change attempts a localStorage write. A stored snapshot check prevents a stale tab from overwriting another tab’s edits.
6. Import converts supported files into validated notes with fresh IDs. Export serializes the active note and starts a browser download using a temporary Blob URL.

### Stored data

The storage value is a JSON object with `version: 1`, a `notes` array, and `activeNoteId`. Each note contains `id`, `title`, `data` (Slate document nodes), `createdAt`, `updatedAt`, and an optional `font`. Invalid stored data is left untouched; the app shows an error and keeps new changes in memory. Storage is origin-specific, so changing the hostname or port uses a different collection.

### Source map

| Location | Responsibility |
| --- | --- |
| `app/` | Next.js routes, root layout, global styles, and shared button styles |
| `src/Components/MTComps/` | Reusable buttons, dropdowns, switches, TextBox, Spinner, and modal shell |
| `src/Components/OTComps/` | Slate editor, toolbar, link dialog, and workspace utilities |
| `src/Components/OTComps/NExplore/` | Sidebar, title search, and editable note rows |
| `src/Components/Popups/` | Import/export, information, and settings content |
| `src/scripts/dataBase.ts` | Collection creation, validation, deletion, and conflict-checked persistence |
| `src/scripts/saving.ts` | React state, autosave, save feedback, and browser navigation |
| `src/scripts/engine.tsx`, `hotkeys.ts`, `links.ts` | Slate rendering, formatting, keyboard behavior, and link editing |
| `src/scripts/importing.ts`, `exporting.ts` | File conversion, validation, and downloads |
| `src/scripts/markdownShortcuts.ts` | Typed Markdown transformations, safe links, and undo batching |
| `src/scripts/setup.tsx` | Dropdown configuration, popup/settings hooks, shortcuts, and word counts |
| `src/scripts/noteRoutes.ts`, `urls.ts`, `tooltips.ts` | Note paths, link normalization, and tooltip placement |
| `src/types/` | Shared component interfaces and Slate custom types |
| `public/` | Static image and icon assets |
| `tests/` | Local Node test suites; ignored by Git |

### Libraries and development tools

These are all direct packages declared in [package.json](package.json); versions below are the declared ranges. [package-lock.json](package-lock.json) records resolved versions and transitive dependencies. Iconify is declared in both dependency sections and is listed once here.

| Package | Declared version | Use |
| --- | --- | --- |
| [Next.js](https://nextjs.org/docs) | `^16.2.6` | App Router, development server, production build, and font loading |
| [React](https://react.dev/) | `19.2.4` | Components, state, effects, and hooks |
| [React DOM](https://react.dev/reference/react-dom) | `19.2.4` | Browser rendering and portals for tooltips/dialogs |
| [Slate](https://docs.slatejs.org/) | `^0.124.1` | Rich-text document model and editing transformations |
| [Slate React](https://docs.slatejs.org/libraries/slate-react) | `^0.124.2` | React bindings and editable surface |
| [Slate History](https://docs.slatejs.org/libraries/slate-history) | `^0.113.1` | Editor undo/redo history |
| [Marked](https://marked.js.org/) | `^18.1.0` | Markdown tokenization for imports |
| [Iconify React](https://iconify.design/docs/icon-components/react/) | `^6.0.2` | Toolbar and interface icons |
| [Tailwind CSS](https://tailwindcss.com/docs) | `^4` | Utility classes, theme styling, and responsive layout |
| [@tailwindcss/postcss](https://www.npmjs.com/package/@tailwindcss/postcss) | `^4` | Tailwind’s PostCSS build integration |
| [TypeScript](https://www.typescriptlang.org/docs/) | `^5` | Static types and compiler checks |
| [ESLint](https://eslint.org/docs/latest/) | `^9` | Source-code linting |
| [eslint-config-next](https://www.npmjs.com/package/eslint-config-next) | `16.2.1` | Next.js and React lint configuration |
| [@types/node](https://www.npmjs.com/package/@types/node) | `^20` | Node.js TypeScript definitions |
| [@types/react](https://www.npmjs.com/package/@types/react) | `^19` | React TypeScript definitions |
| [@types/react-dom](https://www.npmjs.com/package/@types/react-dom) | `^19` | React DOM TypeScript definitions |

Editor fonts: [IBM Plex Serif](https://fonts.google.com/specimen/IBM+Plex+Serif) and [Gamja Flower](https://fonts.google.com/specimen/Gamja+Flower), loaded through `next/font/google`.

### Function documentation

Named functions, components, hooks, and handlers use JSDoc-style `/** ... */` summaries immediately before their declarations, similar to JavaDoc in NetBeans. Add `@param`, `@returns`, and `@throws` when they clarify a function’s contract; TypeScript already supplies parameter types. Keep inline comments for reasoning or non-obvious behavior rather than narrating every line.

### Current limitations

- There is no account system, backend notes database, cross-device sync, or public note sharing. Note URLs only identify data in the current browser.
- Gemini Nano requires a supported desktop browser and an available on-device model.
- Markdown and plain-text exports cannot preserve every Slate property; use JSON for full note fidelity.
- `Save.tsx` remains a placeholder; the active save control is provided by the workspace utilities.
- `/tests/` is ignored as requested. `npm test` requires those local files; a fresh clone will not receive untracked test files through Git.

## Contributors

- [Anish Thapa (@anish-Thapa4)](https://github.com/anish-Thapa4)
- [Samit Prajapati (@SamitPrajapati27)](https://github.com/SamitPrajapati27)

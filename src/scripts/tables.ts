import { Editor, Element, Node, Path, Range, Transforms } from "slate";
import { HistoryEditor } from "slate-history";
import {
  canSwap,
  gridFrom,
  merge,
  mergeRegion,
  owner,
  resizeGrid,
  rowsFrom,
  emptyCell,
} from "./tableGrid.ts";

export function currentTable(editor: Editor) {
  return Editor.above<Element>(editor, {
    match: (n) => Element.isElement(n) && n.type === "table",
  });
}

/** The browser selects text linearly, but a multi-cell edit acts on a rectangle. */
export function acrossCells(editor: Editor) {
  if (!editor.selection || Range.isCollapsed(editor.selection)) return false;
  const { anchor, focus } = editor.selection;
  return (
    !Path.equals(anchor.path.slice(0, 3), focus.path.slice(0, 3)) &&
    [anchor, focus].some((point) => {
      const block = editor.children[point.path[0]];
      return Element.isElement(block) && block.type === "table";
    })
  );
}

export const rowActions = [
  "Insert above",
  "Insert below",
  "Move up",
  "Move down",
  "Delete row",
] as const;
export const columnActions = [
  "Insert left",
  "Insert right",
  "Move left",
  "Move right",
  "Delete column",
] as const;
export const cellActions = [
  "Merge selection",
  "Merge right",
  "Merge down",
  "Split cell",
  "Clear cell",
  "Clear selection",
] as const;
export type Command =
  | "insert"
  | "row"
  | "column"
  | "remove"
  | "Exit table"
  | (typeof rowActions)[number]
  | (typeof columnActions)[number]
  | (typeof cellActions)[number];

export function tableContext(editor: Editor) {
  const entry = currentTable(editor);
  if (!entry || !editor.selection) return;
  const [table, path] = entry;
  const grid = gridFrom(table);
  const { anchor, focus } = editor.selection;
  const a = owner(grid, anchor.path[1], anchor.path[2]);
  const tile = owner(grid, focus.path[1], focus.path[2]);
  if (!a || !tile) return;
  const { r, c, h, w } = tile;
  const right = owner(grid, r, c + w),
    down = owner(grid, r + h, c);
  const regions = {
    "Merge selection": mergeRegion(grid, a, tile),
    "Merge right": right && right.r === r && right.h === h ? mergeRegion(grid, tile, right) : undefined,
    "Merge down": down && down.c === c && down.w === w ? mergeRegion(grid, tile, down) : undefined,
  };
  const allowed: Partial<Record<Command, boolean>> = {
    "Clear selection": !!regions["Merge selection"],
    "Clear cell": a === tile,
    "Merge selection": !!regions["Merge selection"],
    "Merge right": !!regions["Merge right"],
    "Merge down": !!regions["Merge down"],
    "Split cell": w > 1 || h > 1,
    "Move up": canSwap(grid, "r", r, r - 1),
    "Move down": canSwap(grid, "r", r, r + 1),
    "Move left": canSwap(grid, "c", c, c - 1),
    "Move right": canSwap(grid, "c", c, c + 1),
    "Delete row": grid.height > 1,
    "Delete column": grid.width > 1,
  };
  if(table.frontMatter){
    for(const action of columnActions)allowed[action]=false;
    allowed.column=allowed["Merge selection"]=allowed["Merge right"]=allowed["Merge down"]=false;
  }
  return { grid, table, path, tile, regions, can: (command: Command) => allowed[command] !== false };
}

export function editTable(editor: Editor, command: Command, columns = 3) {
  function update() {
    if (command === "insert") {
      if (currentTable(editor)) return;
      const index = editor.selection ? editor.selection.focus.path[0] + 1 : editor.children.length;
      const table: Element = {
        type: "table",
        children: rowsFrom({ height: 3, width: columns, tiles: [] }),
      };
      Transforms.insertNodes(editor, table, { at: [index] });
      if (index === editor.children.length - 1)
        Transforms.insertNodes(
          editor,
          { type: "paragraph", children: [{ text: "" }] },
          { at: [index + 1] },
        );
      Transforms.select(editor, Editor.start(editor, [index, 0, 0]));
      return;
    }
    const ctx = tableContext(editor);
    if (!ctx || !ctx.can(command)) return;
    const { grid, table, path, tile, regions } = ctx;
    const { r, c, h, w } = tile;
    let y = r,
      x = c;
    if (command === "remove" || command === "Exit table") {
      if (command === "remove") Transforms.removeNodes(editor, { at: path });
      const next = path[0] + Number(command === "Exit table");
      if (
        next >= editor.children.length ||
        (command === "Exit table" &&
          Element.isElement(editor.children[next]) &&
          editor.children[next].type === "table")
      )
        Transforms.insertNodes(editor, { type: "paragraph", children: [{ text: "" }] }, { at: [next] });
      Transforms.select(editor, Editor.start(editor, [next]));
      return;
    }
    if (command === "Merge right" || command === "Merge down" || command === "Merge selection") {
      const region = regions[command]!;
      merge(grid, region);
      y = region.r;
      x = region.c;
    } else if (command === "Split cell") {
      tile.h = tile.w = 1;
    } else if (command === "Clear selection") {
      const region = regions["Merge selection"]!;
      for (const part of region.parts) part.cell = emptyCell();
      x = region.c;
      y = region.r;
    } else if (command === "Clear cell") {
      tile.cell = emptyCell();
    } else if (command === "row" || command === "Insert above" || command === "Insert below") {
      y = command === "row" ? grid.height : command === "Insert above" ? r : r + h;
      if (command === "row") x = 0;
      resizeGrid(grid, "r", y, 1);
    } else if (command === "column" || command === "Insert left" || command === "Insert right") {
      x = command === "column" ? grid.width : command === "Insert left" ? c : c + w;
      if (command === "column") y = 0;
      resizeGrid(grid, "c", x, 1);
    } else if (command === "Delete row" || command === "Delete column") {
      const vertical = command === "Delete row";
      resizeGrid(grid, vertical ? "r" : "c", vertical ? r : c, -1);
      y = Math.min(y, grid.height - 1);
      x = Math.min(x, grid.width - 1);
    } else {
      const axis = command === "Move up" || command === "Move down" ? "r" : "c";
      const index = tile[axis];
      const next = index + (command === "Move up" || command === "Move left" ? -1 : 1);
      for (const part of grid.tiles) {
        if (part[axis] === index) part[axis] = next;
        else if (part[axis] === next) part[axis] = index;
      }
      y = tile.r;
      x = tile.c;
    }
    const target = owner(grid, y, x);
    Transforms.removeNodes(editor, { at: path });
    Transforms.insertNodes(editor, { ...table, children: rowsFrom(grid) }, { at: path });
    Transforms.select(editor, Editor.start(editor, [...path, target?.r ?? y, target?.c ?? x]));
  }
  const run = () => Editor.withoutNormalizing(editor, update);
  if (HistoryEditor.isHistoryEditor(editor)) HistoryEditor.withNewBatch(editor, run);
  else run();
}

export function moveCell(editor: Editor, backwards: boolean) {
  const ctx = tableContext(editor);
  if (!ctx) return false;
  const { grid, path, tile } = ctx;
  const index = grid.tiles.indexOf(tile) + (backwards ? -1 : 1);
  const next = grid.tiles[index];
  if (next) Transforms.select(editor, Editor.start(editor, [...path, next.r, next.c]));
  else if (!backwards) editTable(editor, "row");
  else if (path[0]) Transforms.select(editor, Editor.end(editor, Path.previous(path)));
  return true;
}
// Keep mobile input and keyboard deletion from joining adjacent cells or blocks.
export function withTables<T extends Editor>(editor: T): T {
  const {
    getFragment,
    deleteFragment,
    deleteBackward,
    deleteForward,
    insertBreak,
    insertSoftBreak,
    insertText,
    insertFragment,
  } = editor;
  editor.getFragment = () => {
    if (!acrossCells(editor)) return getFragment();
    const region = tableContext(editor)?.regions["Merge selection"];
    if (!region) return getFragment();
    const tiles = region.parts.map((tile) => ({ ...tile, r: tile.r - region.r, c: tile.c - region.c }));
    return [{ type: "table", children: rowsFrom({ height: region.h, width: region.w, tiles }) }];
  };
  editor.deleteFragment = (options) => {
    if (!acrossCells(editor)) return deleteFragment(options);
    if (currentTable(editor)) return editTable(editor, "Clear selection");
    // Slate's default deletion can fold a paragraph into a table row when
    // an imported note starts or ends with a table.
    if (!editor.selection) return;
    const [start, end] = Range.edges(editor.selection);
    if (!Editor.isStart(editor, start, []) || !Editor.isEnd(editor, end, [])) return;
    const clearDocument = () =>
      Editor.withoutNormalizing(editor, () => {
        for (let i = editor.children.length - 1; i >= 0; i--)
          Transforms.removeNodes(editor, { at: [i] });
        Transforms.insertNodes(
          editor,
          { type: "paragraph", children: [{ text: "" }] },
          { at: [0], select: true },
        );
      });
    if (HistoryEditor.isHistoryEditor(editor)) HistoryEditor.withNewBatch(editor, clearDocument);
    else clearDocument();
  };
  editor.insertFragment = (fragment, options) => {
    if (!currentTable(editor)) {
      if (!acrossCells(editor)) return insertFragment(fragment, options);
      return;
    }
    editor.insertText(fragment.map((n) => Node.string(n)).join(" "));
  };
  function blocked(back: boolean) {
    if (!editor.selection || !Range.isCollapsed(editor.selection)) return false;
    const point = editor.selection.focus;
    const adjacent = back ? Editor.before(editor, point) : Editor.after(editor, point);
    if (currentTable(editor))
      return !adjacent || !Path.equals(point.path.slice(0, 3), adjacent.path.slice(0, 3));
    const neighbor = adjacent && editor.children[adjacent.path[0]];
    return Element.isElement(neighbor) && neighbor.type === "table";
  }
  editor.deleteBackward = (unit) => {
    if (!blocked(true)) deleteBackward(unit);
  };
  editor.deleteForward = (unit) => {
    if (!blocked(false)) deleteForward(unit);
  };
  editor.insertBreak = () => {
    if (!moveCell(editor, false) && !acrossCells(editor)) insertBreak();
  };
  editor.insertSoftBreak = () => {
    if (!moveCell(editor, false) && !acrossCells(editor)) insertSoftBreak();
  };
  editor.insertText = (text, options) => {
    if (acrossCells(editor)) {
      editor.deleteFragment();
      if (acrossCells(editor)) return;
    }
    insertText(currentTable(editor) ? text.replace(/[\r\n]+/g, " ") : text, options);
  };
  return editor;
}

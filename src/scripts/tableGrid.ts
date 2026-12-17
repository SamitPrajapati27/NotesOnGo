import type { CustomElement as Cell } from "../types/NewSlateTypes";

export type Tile = { r: number; c: number; h: number; w: number; cell: Cell };
export type Grid = { height: number; width: number; tiles: Tile[] };

export const emptyCell = (): Cell => ({ type: "table-cell", children: [{ text: "" }] });

/** Keep rectangular Slate paths even where a DOM cell spans several slots. */
export function gridFrom(table: Cell): Grid {
  const rows = table.children as Cell[];
  const tiles: Tile[] = [];
  rows.forEach((row, r) =>
    (row.children as Cell[]).forEach((cell, c) => {
      if (!cell.covered) tiles.push({ r, c, h: cell.rowSpan ?? 1, w: cell.colSpan ?? 1, cell });
    }),
  );
  return { height: rows.length, width: rows[0].children.length, tiles };
}

/** Reject overlaps, out-of-bounds spans, and hidden text in imported JSON. */
export function validSpans(table: Cell) {
  const rows = table.children as Cell[];
  const covered = new Set<number>();
  const width = rows[0].children.length;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < width; c++) {
      const cell = rows[r].children[c] as Cell;
      if (covered.has(r * width + c)) {
        const first = cell.children[0];
        if (
          cell.covered !== true ||
          cell.rowSpan !== undefined ||
          cell.colSpan !== undefined ||
          cell.children.length !== 1 ||
          !("text" in first) ||
          first.text !== ""
        )
          return false;
        continue;
      }
      if (cell.covered !== undefined) return false;
      const { rowSpan: h = 1, colSpan: w = 1 } = cell;
      if (
        !Number.isInteger(h) ||
        !Number.isInteger(w) ||
        h < 1 ||
        w < 1 ||
        r + h > rows.length ||
        c + w > width
      )
        return false;
      if (h === 1 && w === 1) continue;
      for (let i = r; i < r + h; i++)
        for (let j = c; j < c + w; j++) {
          const index = i * width + j;
          if (covered.has(index)) return false;
          covered.add(index);
        }
    }
  }
  return true;
}

export function rowsFrom({ height, width, tiles }: Grid): Cell[] {
  const rows: Cell[] = Array.from({ length: height }, () => ({
    type: "table-row",
    children: Array.from({ length: width }, emptyCell),
  }));
  for (const { r, c, h, w, cell } of tiles) {
    const anchor = { ...cell };
    if (h > 1) anchor.rowSpan = h;
    else delete anchor.rowSpan;
    if (w > 1) anchor.colSpan = w;
    else delete anchor.colSpan;
    rows[r].children[c] = anchor;
    for (let i = r; i < r + h; i++)
      for (let j = c; j < c + w; j++) {
        if (i !== r || j !== c) rows[i].children[j] = { ...emptyCell(), covered: true };
      }
  }
  return rows;
}

export function owner(grid: Grid, r: number, c: number) {
  return grid.tiles.find(
    (tile) => r >= tile.r && r < tile.r + tile.h && c >= tile.c && c < tile.c + tile.w,
  );
}

/** Merge only whole cells. Partial intersections would conceal other cells' data. */
export function mergeRegion(grid: Grid, a: Tile, b?: Tile) {
  if (!b || a === b) return;
  const r = Math.min(a.r, b.r),
    c = Math.min(a.c, b.c);
  const endR = Math.max(a.r + a.h, b.r + b.h),
    endC = Math.max(a.c + a.w, b.c + b.w);
  const parts = grid.tiles.filter((t) => t.r < endR && t.r + t.h > r && t.c < endC && t.c + t.w > c);
  if (parts.some((t) => t.r < r || t.c < c || t.r + t.h > endR || t.c + t.w > endC)) return;
  return { r, c, h: endR - r, w: endC - c, parts };
}

export function merge(grid: Grid, region: NonNullable<ReturnType<typeof mergeRegion>>) {
  const { parts, r, c, h, w } = region;
  const children: Cell["children"] = [];
  for (const { cell } of parts) {
    if (!cell.children.some((child) => !("text" in child) || child.text)) continue;
    if (children.length) children.push({ text: " " });
    children.push(...cell.children);
  }
  const merged = new Set(parts);
  grid.tiles = grid.tiles.filter((t) => !merged.has(t));
  grid.tiles.push({
    r,
    c,
    h,
    w,
    cell: { ...parts[0].cell, children: children.length ? children : [{ text: "" }] },
  });
}

/** Row and column edits use the same interval rules. Deleting an anchor keeps the rest of its span. */
export function resizeGrid(grid: Grid, axis: "r" | "c", index: number, delta: 1 | -1) {
  const span = axis === "r" ? "h" : "w";
  const size = axis === "r" ? "height" : "width";
  grid[size] += delta;
  for (const tile of grid.tiles) {
    if (tile[axis] > index || (tile[axis] === index && delta === 1)) tile[axis] += delta;
    else if (tile[axis] + tile[span] > index) tile[span] += delta;
  }
  grid.tiles = grid.tiles.filter((t) => t[span] > 0);
}

export function canSwap(grid: Grid, axis: "r" | "c", index: number, target: number) {
  const size = axis === "r" ? grid.height : grid.width;
  const span = axis === "r" ? "h" : "w";
  return (
    target >= 0 &&
    target < size &&
    !grid.tiles.some(
      (t) =>
        t[span] > 1 && t[axis] <= Math.max(index, target) && t[axis] + t[span] > Math.min(index, target),
    )
  );
}

"use client";
import { Action, Icon, type IconName } from "@anish-thapa4/forma";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Path, Transforms, type Range } from "slate";
import { ReactEditor, useSlateStatic } from "slate-react";
import { toggleBlock } from "@/src/scripts/formatting";
import {
  cellActions,
  columnActions,
  editTable,
  rowActions,
  tableContext,
  type Command,
} from "@/src/scripts/tables";
import InsertIcon from "./InsertIcon";

export type MenuTarget = {
  x: number;
  y: number;
  selection: Range;
  context: ReturnType<typeof tableContext>;
};
const symbols: Partial<Record<Command, IconName>> = {
  "Move left": "lucide:arrow-left",
  "Move right": "lucide:arrow-right",
  "Move up": "lucide:arrow-up",
  "Move down": "lucide:arrow-down",
  "Delete row": "lucide:trash",
  "Delete column": "lucide:trash",
  "Clear cell": "lucide:x",
  "Clear selection": "lucide:x",
  "Merge selection": "lucide:blocks",
  "Merge right": "lucide:arrow-right",
  "Merge down": "lucide:arrow-down",
  "Split cell": "lucide:layout-grid",
  "Exit table": "lucide:corner-down-left",
  remove: "lucide:trash",
};

export default function EditorMenu({
  target,
  close,
  onIcon,
  onLink,
}: {
  target: MenuTarget;
  close: () => void;
  onIcon: () => void;
  onLink: () => void;
}) {
  const editor = useSlateStatic();
  const ref = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<"Row" | "Column" | null>(null);
  const { context: ctx, x, y, selection } = target;
  useLayoutEffect(() => {
    const menu = ref.current!;
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + "px";
    menu.scrollTop = 0;
    menu.focus({ preventScroll: true });
    const dismiss = (event: Event) => {
      if (!menu.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", close);
    };
  }, [x, y, panel, close]);

  function run(action?: () => void, focus = true) {
    close();
    Transforms.select(editor, selection);
    action?.();
    if (focus) requestAnimationFrame(() => ReactEditor.focus(editor));
  }
  function item(label: string, icon: IconName | "smile", action: () => void, more = false) {
    return (
      <Action
        key={label}
        role="menuitem"
        onClick={action}
        className={/^(Delete|Remove)/.test(label) ? "danger" : undefined}
      >
        {icon === "smile" ? <InsertIcon /> : <Icon name={icon} size={17} />}
        <span className="flex-1">{label}</span>
        {more && <Icon name="lucide:chevron-right" size={16} />}
      </Action>
    );
  }
  function command(cmd: Command) {
    if (!ctx?.can(cmd)) return null;
    return item(cmd === "remove" ? "Remove table" : cmd, symbols[cmd] ?? "lucide:plus", () =>
      run(() => editTable(editor, cmd)),
    );
  }
  return createPortal(
    <div
      role="menu"
      aria-label={ctx ? "Table actions" : "Insert"}
      ref={ref}
      className="forma-menu editor-menu"
      tabIndex={-1}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        const { key } = event;
        if (key === "Escape" || key === "ArrowLeft" || key === "Tab") {
          event.preventDefault();
          if (panel && key !== "Tab") setPanel(null);
          else run();
        } else if (key === "ArrowUp" || key === "ArrowDown") {
          event.preventDefault();
          const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          buttons[
            (index + (key === "ArrowDown" ? 1 : index === -1 ? 0 : -1) + buttons.length) % buttons.length
          ]?.focus();
        }
      }}
    >
      {ctx && panel ? (
        <>
          {item("Table actions", "lucide:chevron-left", () => setPanel(null))}
          <hr />
          {(panel === "Row" ? rowActions : columnActions).map(command)}
        </>
      ) : (
        <>
          {ctx && (
            <>
              {item("Row " + (ctx.tile.r + 1), "lucide:list", () => setPanel("Row"), true)}
              {!ctx.table.frontMatter && item("Column " + (ctx.tile.c + 1), "lucide:panel-left", () => setPanel("Column"), true)}
              <hr />
              {cellActions.map(command)}
              <hr />
            </>
          )}
          {item("Insert icon", "smile", () => run(onIcon, false))}
          {Path.equals(selection.anchor.path.slice(0, -1), selection.focus.path.slice(0, -1)) &&
            item("Insert link", "lucide:link", () => run(onLink, false))}
          {ctx ? (
            <>
              <hr />
              {command("Exit table")}
              {command("remove")}
            </>
          ) : (
            <>
              {item("Insert table", "lucide:layout-grid", () => run(() => editTable(editor, "insert")))}
              {item("Checklist", "lucide:circle-check", () =>
                run(() => toggleBlock(editor, "task-list")),
              )}
            </>
          )}
        </>
      )}
    </div>,
    document.body,
  );
}

"use client";
import { Action, Button, Icon, type IconName } from "@anish-thapa4/forma";
import { useId, useRef, useState } from "react";

type Props = {
  label: string;
  actions: readonly (readonly [string, IconName, () => void])[];
  saved?: boolean;
  dirty?: boolean;
};

/** The top layer keeps actions visible even in a scrolling note list. */
export default function ActionsMenu({ label, actions, saved, dirty }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div ref={root} className="shrink-0">
      <Button variant="icon relative" popoverTarget={id} aria-expanded={open} aria-label={label}>
        <Icon name={saved ? "lucide:check" : "lucide:ellipsis"} size={20} />
        {dirty && <span className="unsaved-dot" />}
      </Button>
      <div
        popover="auto"
        id={id}
        className="note-actions fixed m-0 w-44 p-1 border border-primary-border"
        onToggle={(event) => {
          const menu = event.currentTarget;
          const trigger = root.current?.querySelector("button");
          const visible = menu.matches(":popover-open");
          setOpen(visible);
          if (!visible || !trigger) return;
          const rect = trigger.getBoundingClientRect();
          const below = rect.bottom + 6;
          menu.style.left = Math.max(8, rect.right - menu.offsetWidth) + "px";
          menu.style.top =
            (below + menu.offsetHeight <= innerHeight - 8
              ? below
              : Math.max(8, rect.top - menu.offsetHeight - 6)) + "px";
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !root.current?.contains(event.relatedTarget))
            event.currentTarget.hidePopover();
        }}
      >
        {actions.map(([name, icon, action]) => (
          <Action
            key={name}
            className="flex items-center gap-3 w-full px-3 py-2 text-sm rounded-md hover:bg-primary-bg"
            onClick={(event) => {
              event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
              root.current?.querySelector("button")?.focus({ preventScroll: true });
              action();
            }}
          >
            <Icon name={icon} size={16} />
            {name}
          </Action>
        ))}
      </div>
    </div>
  );
}

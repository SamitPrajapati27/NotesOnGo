import { useEffect, useState } from "react";

const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const full = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Show local time for today and a compact date for earlier edits. */
export default function NoteTimestamp({
  createdAt,
  updatedAt,
}: {
  createdAt: string;
  updatedAt: string;
}) {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const timer = window.setTimeout(
      () => setToday(new Date()),
      Math.max(0, next.getTime() - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [today]);
  const created = new Date(createdAt);
  const edited = new Date(updatedAt);
  const hasEdit = Number.isFinite(+edited) && +edited !== +created;
  const stamp = hasEdit ? edited : created;
  if (!Number.isFinite(+stamp)) return null;
  const label = hasEdit ? "Edited" : "Created";
  const display =
    today.toDateString() === stamp.toDateString()
      ? time.format(stamp)
      : today.getFullYear() === stamp.getFullYear()
        ? date.format(stamp)
        : stamp.toLocaleDateString();
  const detail = [
    Number.isFinite(+created) && "Created " + full.format(created),
    hasEdit && "Last edited " + full.format(edited),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <time dateTime={stamp.toISOString()} className="mr-auto truncate" title={detail} aria-label={detail}>
      {label} {display}
    </time>
  );
}

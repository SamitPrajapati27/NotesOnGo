/** Use the favicon silhouette with the current Forma theme's ink. */
export default function Logo({ size = 38 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0"
      style={{
        width: size,
        height: size,
        background: "var(--ink)",
        mask: "url(/notes-mark.svg) center / contain no-repeat",
      }}
    />
  );
}

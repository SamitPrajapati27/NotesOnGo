import { Loading } from "@anish-thapa4/forma";
import Logo from "./Logo";

export default function Spinner({
  label = "Loading…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  if (compact) return <Loading size="sm" label={label} />;
  return (
    <div className="flex flex-col items-center gap-4">
      <Logo size={52} />
      <Loading label={label} />
    </div>
  );
}

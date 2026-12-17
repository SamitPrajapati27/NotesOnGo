"use client";
import { Button, EmptyState, Icon } from "@anish-thapa4/forma";
import { useRouter } from "next/navigation";

export default function NoteNotFound({ onHome }: { onHome?: () => void }) {
  const router = useRouter();
  return <main className="grid min-h-dvh place-items-center p-5">
    <div className="panel">
      <EmptyState title="Note not found" icon={<Icon name="lucide:file-text" size={24} />}
        action={<Button variant="primary" onClick={onHome ?? (() => router.replace("/"))}>Open my notes</Button>}>
        This note may have been deleted or saved in another browser.
      </EmptyState>
    </div>
  </main>;
}

"use client";
import { Button, EmptyState, Icon } from "@anish-thapa4/forma";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="grid min-h-dvh place-items-center p-5">
    <div className="panel">
      <EmptyState title="Couldn’t open your notes" icon={<Icon name="lucide:triangle-exclamation-point" />}
        action={<Button variant="primary" onClick={reset}>Try again</Button>}>
        Retry to reopen the workspace without clearing browser storage.
      </EmptyState>
    </div>
  </main>;
}

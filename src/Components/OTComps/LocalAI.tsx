"use client";
import { Badge, Button, Dialog, Icon, Loading, Progress } from "@anish-thapa4/forma";
import { useEffect, useRef, useState } from "react";
import { useSlateStatic, ReactEditor } from "slate-react";
import { aiSource, appendSuggestion, replaceSuggestion } from "@/src/scripts/aiEdits";
import { checkNano, promptNano, type Tokens, type Availability, type Task } from "@/src/scripts/nano";

const choices = [
  ["Summarize", "lucide:file-text"],
  ["Clean up", "lucide:pencil"],
  ["Action items", "lucide:circle-check"],
  ["Ask", "lucide:message-circle"],
] as const;

/** Preview a local suggestion and apply it only after explicit review. */
export default function LocalAI({ close }: { close: () => void }) {
  const editor = useSlateStatic();
  const [source] = useState(() => aiSource(editor));
  const [status, setStatus] = useState<Availability | "checking">("checking");
  const [task, setTask] = useState<Task>("Summarize");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [tokens, setTokens] = useState<Tokens | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    let mounted = true;
    checkNano().then((state) => {
      if (mounted) setStatus(state);
    });
    return () => {
      mounted = false;
      active.current?.abort();
    };
  }, []);

  const downloading = status === "downloading" || status === "downloadable";
  const noTasks = task === "Action items" && result === "NO_TASKS";

  async function generate() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setTokens(null);
    setBusy(true);
    setError("");
    setResult("");
    setProgress(null);
    try {
      const answer = await promptNano({
        task,
        text: source.text,
        question,
        signal: controller.signal,
        onTokens: setTokens,
        onDownload: setProgress,
        onReady: () => {
          setStatus("available");
          setProgress(null);
        },
      });
      if (!controller.signal.aborted) setResult(answer);
    } catch (reason) {
      if (controller.signal.aborted) return;
      const name = reason instanceof Error ? reason.name : "";
      setError(
        name === "QuotaExceededError" || name === "InputTooLargeError"
          ? "This is too long for Gemini Nano. Select a shorter passage and try again."
          : name === "NotAllowedError"
            ? "Chrome blocked the model. Check this site's on-device AI permission and try again."
            : "Gemini Nano couldn’t finish. Check the model in Chrome or try a shorter selection.",
      );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  function stop() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setProgress(null);
  }

  function apply(replace: boolean) {
    if (replace && source.replaceRange) replaceSuggestion(editor, source.replaceRange, result);
    else appendSuggestion(editor, task, result);
    close();
    requestAnimationFrame(() => ReactEditor.focus(editor));
  }

  return (
    <Dialog title="Gemini Nano" variant="nano-dialog" close={close}>
      <div className="grid gap-4">
        <div className="flex gap-2 items-center justify-between">
          <Badge>Local model</Badge>
          <span className="flex gap-1 items-center text-xs text-muted-foreground">
            <Icon name="lucide:lock" size={14} /> On device
          </span>
        </div>
        {status === "checking" ? (
          <Loading label="Checking this browser…" />
        ) : status === "unavailable" ? (
          <>
            <p>
              Gemini Nano isn’t available in this browser. Use a supported desktop version of Chrome to
              summarize notes, clean up writing, extract tasks or ask a question.
            </p>
            <p className="text-sm">
              Notes are stored in this browser. To move one to Chrome, export it as JSON and import it
              there.
            </p>
            <a
              className="underline underline-offset-4"
              href="https://developer.chrome.com/docs/ai/prompt-api#hardware-requirements"
              target="_blank"
              rel="noopener noreferrer"
            >
              Check Chrome requirements
            </a>
          </>
        ) : !source.text ? (
          <p>Write something in your note, then open Gemini Nano to work on it.</p>
        ) : (
          <>
            <p className="text-sm">
              Using {source.selected ? "selected text" : "the full note"}. Your text stays on this
              device. Replies are in English.
            </p>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="AI task">
              {choices.map(([label, icon]) => (
                <Button
                  key={label}
                  disabled={busy}
                  aria-pressed={task === label}
                  onClick={() => {
                    setTask(label);
                    setResult("");
                    setError("");
                  }}
                >
                  <Icon name={icon} size={16} />
                  {label}
                </Button>
              ))}
            </div>
            {task === "Ask" && (
              <textarea
                className="field resize-y"
                disabled={busy}
                value={question}
                aria-label="Question"
                placeholder="What did we decide?"
                rows={2}
                onChange={(event) => {
                  setQuestion(event.target.value);
                  setResult("");
                }}
              />
            )}
            {downloading && !busy && (
              <p className="text-sm">
                Chrome needs to download Gemini Nano before first use. This may take several gigabytes.
              </p>
            )}
            {tokens && (busy || result || error) && (
              <p role="status" className="text-xs tabular-nums text-muted-foreground">
                {tokens.total.toLocaleString()} tokens total · {tokens.remaining.toLocaleString()}{" "}
                remaining
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            {busy && (
              <div role="status">
                {progress === null ? (
                  <Loading label={downloading ? "Preparing Gemini Nano…" : "Working on your note…"} />
                ) : (
                  <Progress label="Downloading model" value={progress} max={100} />
                )}
              </div>
            )}
            {result && (
              <div role="status">
                {noTasks ? (
                  <p>No action items found.</p>
                ) : (
                  <>
                    <p className="text-xs mb-2">Review the suggestion before adding it.</p>
                    <div className="nano-result" tabIndex={0}>
                      {result}
                    </div>
                  </>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2 justify-end">
              {busy ? (
                <Button onClick={stop}>Stop</Button>
              ) : (
                <>
                  <Button
                    variant={result ? "" : "primary"}
                    disabled={task === "Ask" && !question.trim()}
                    onClick={generate}
                  >
                    {result ? "Try again" : status === "downloadable" ? "Download and run" : "Generate"}
                  </Button>
                  {result && !noTasks && (
                    <>
                      {source.replaceRange && task === "Clean up" && (
                        <Button onClick={() => apply(true)}>Replace selection</Button>
                      )}
                      <Button variant="primary" onClick={() => apply(false)}>
                        {task === "Action items"
                          ? "Add checklist"
                          : task === "Summarize"
                            ? "Insert summary"
                            : "Add to note"}
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

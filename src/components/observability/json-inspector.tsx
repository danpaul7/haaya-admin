"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronRight, Copy } from "lucide-react";
import { toast } from "sonner";
import { getApiBaseUrl } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export type ImageUrls = Record<string, { url: string; mime: string; bytes: number }>;

const LINE_HEIGHT = 18;
const VIEWPORT = 480;
const VIRTUALIZE_LINES = 1500;
const ARRAY_PAGE = 100;

function resolveImageUrl(url: string) {
  return url.startsWith("/") ? `${getApiBaseUrl()}${url}` : url;
}

/** LLM raw outputs arrive as JSON strings; show them structured when they parse. */
function maybeParse(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          toast.error("Clipboard unavailable");
        }
      }}
      className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-muted/40 hover:text-foreground"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : label}
    </button>
  );
}

function ImageRef({ value, images }: { value: Record<string, unknown>; images?: ImageUrls }) {
  const sha = String(value.sha256 ?? "");
  const resolved = images?.[sha];
  return (
    <div className="my-1 inline-flex items-start gap-3 rounded-md border border-border bg-muted/30 p-2">
      {resolved ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolveImageUrl(resolved.url)}
          alt="Traced input image"
          className="max-h-48 max-w-[240px] rounded object-contain"
        />
      ) : null}
      <div className="text-[11px] text-muted-foreground">
        <div className="font-medium text-foreground">Image reference</div>
        <div className="font-mono">sha256 {sha.slice(0, 16)}…</div>
        <div>
          {String(value.mime ?? "")} · {Number(value.bytes ?? 0).toLocaleString()} bytes
        </div>
        {!resolved ? <div className="mt-1">Preview unavailable (expired or not stored).</div> : null}
      </div>
    </div>
  );
}

function Primitive({ value }: { value: unknown }) {
  if (value === null) return <span className="text-zinc-400">null</span>;
  if (typeof value === "string") {
    return <span className="whitespace-pre-wrap break-words text-emerald-700">&quot;{value}&quot;</span>;
  }
  if (typeof value === "number") return <span className="text-sky-700">{value}</span>;
  if (typeof value === "boolean") return <span className="text-violet-700">{String(value)}</span>;
  return <span>{String(value)}</span>;
}

function Node({
  name,
  value,
  depth,
  images,
}: {
  name?: string;
  value: unknown;
  depth: number;
  images?: ImageUrls;
}) {
  const [open, setOpen] = useState(depth < 2);
  const [shown, setShown] = useState(ARRAY_PAGE);
  const label = name !== undefined ? <span className="text-zinc-500">{name}: </span> : null;

  if (value && typeof value === "object" && (value as Record<string, unknown>).redacted === "image") {
    return (
      <div style={{ paddingLeft: depth * 14 }}>
        {label}
        <ImageRef value={value as Record<string, unknown>} images={images} />
      </div>
    );
  }

  if (value === null || typeof value !== "object") {
    return (
      <div style={{ paddingLeft: depth * 14 }} className="leading-[18px]">
        {label}
        <Primitive value={value} />
      </div>
    );
  }

  const isArray = Array.isArray(value);
  const entries: [string, unknown][] = isArray
    ? (value as unknown[]).map((item, index) => [String(index), item])
    : Object.entries(value as Record<string, unknown>);
  const summary = isArray ? `[${entries.length}]` : `{${entries.length}}`;
  const visible = entries.slice(0, shown);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{ paddingLeft: depth * 14 }}
        className="flex items-center gap-0.5 leading-[18px] hover:bg-muted/40"
      >
        {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        {label}
        <span className="text-zinc-400">{summary}</span>
      </button>
      {open ? (
        <>
          {visible.map(([key, child]) => (
            <Node key={key} name={key} value={child} depth={depth + 1} images={images} />
          ))}
          {entries.length > shown ? (
            <button
              type="button"
              style={{ paddingLeft: (depth + 1) * 14 }}
              className="text-[11px] text-success hover:underline"
              onClick={() => setShown((n) => n + ARRAY_PAGE)}
            >
              Show {Math.min(ARRAY_PAGE, entries.length - shown)} more of {entries.length - shown}
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/** Renders only visible lines so multi-megabyte payloads stay responsive. */
function VirtualLines({ lines }: { lines: string[] }) {
  const [scrollTop, setScrollTop] = useState(0);
  const start = Math.max(0, Math.floor(scrollTop / LINE_HEIGHT) - 20);
  const end = Math.min(lines.length, start + Math.ceil(VIEWPORT / LINE_HEIGHT) + 40);
  return (
    <div
      className="relative overflow-auto rounded-md border border-border bg-zinc-950 font-mono text-[11px] text-zinc-100"
      style={{ height: VIEWPORT }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <div style={{ height: lines.length * LINE_HEIGHT, position: "relative" }}>
        <div style={{ position: "absolute", top: start * LINE_HEIGHT, left: 0, right: 0 }}>
          {lines.slice(start, end).map((line, index) => (
            <div key={start + index} className="flex whitespace-pre" style={{ height: LINE_HEIGHT }}>
              <span className="w-12 shrink-0 select-none pr-3 text-right text-zinc-500">{start + index + 1}</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function JsonInspector({
  title,
  value,
  images,
  emptyLabel = "Not captured",
}: {
  title: string;
  value: unknown;
  images?: ImageUrls;
  emptyLabel?: string;
}) {
  const [mode, setMode] = useState<"pretty" | "raw">("pretty");
  const parsed = useMemo(() => maybeParse(value), [value]);
  const raw = useMemo(() => {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") {
      return parsed !== value ? JSON.stringify(parsed, null, 2) : value;
    }
    return JSON.stringify(value, null, 2);
  }, [value, parsed]);
  const lines = useMemo(() => raw.split("\n"), [raw]);
  const empty = value === null || value === undefined;

  let body: ReactNode;
  if (empty) {
    body = <p className="py-4 text-center text-xs text-muted-foreground">{emptyLabel}</p>;
  } else if (mode === "raw") {
    body =
      lines.length > VIRTUALIZE_LINES ? (
        <VirtualLines lines={lines} />
      ) : (
        <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-zinc-950 p-3 font-mono text-[11px] text-zinc-100">
          {raw}
        </pre>
      );
  } else {
    body = (
      <div className="max-h-[480px] overflow-auto rounded-md border border-border bg-white p-2 font-mono text-[11px]">
        <Node value={parsed} depth={0} images={images} />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
          {!empty ? (
            <span className="ml-2 font-normal normal-case tracking-normal">
              {(raw.length / 1024).toFixed(raw.length > 10_240 ? 0 : 1)} KB
            </span>
          ) : null}
        </div>
        {!empty ? (
          <div className="flex items-center gap-1">
            <div className="inline-flex rounded border border-border p-0.5 text-[11px]">
              {(["pretty", "raw"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={cn(
                    "rounded px-2 py-0.5 capitalize",
                    mode === m ? "bg-muted font-medium text-foreground" : "text-muted-foreground",
                  )}
                >
                  {m === "raw" ? "Raw JSON" : "Pretty"}
                </button>
              ))}
            </div>
            <CopyButton text={raw} />
          </div>
        ) : null}
      </div>
      {body}
    </div>
  );
}

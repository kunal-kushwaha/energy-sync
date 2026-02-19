"use client";

import { useMemo } from "react";

const FALLBACK_TIP = "Recipient prefers Green energy. Try: 'Could we explore this?'";

type Clash = { sentence: string; reason: string };

function buildSegments(
  text: string,
  clashing: Clash[]
): { type: "normal" | "clash"; text: string; reason?: string }[] {
  if (!clashing.length) return [{ type: "normal", text }];
  const segments: { type: "normal" | "clash"; text: string; reason?: string }[] = [];
  const sorted = [...clashing].sort((a, b) => text.indexOf(a.sentence) - text.indexOf(b.sentence));
  let last = 0;
  for (const { sentence, reason } of sorted) {
    const start = text.indexOf(sentence, last);
    if (start === -1) continue;
    const end = start + sentence.length;
    if (start > last) segments.push({ type: "normal", text: text.slice(last, start) });
    segments.push({ type: "clash", text: sentence, reason: reason || FALLBACK_TIP });
    last = end;
  }
  if (last < text.length) segments.push({ type: "normal", text: text.slice(last) });
  return segments;
}

export function SmartEditor({
  value,
  onChange,
  placeholder,
  clashingSentences = [],
  disabled,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  clashingSentences?: Clash[];
  disabled?: boolean;
  className?: string;
}) {
  const segments = useMemo(() => buildSegments(value, clashingSentences), [value, clashingSentences]);

  return (
    <div className={`relative ${className}`}>
      <textarea
        aria-label="Draft email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="relative z-0 min-h-[200px] w-full resize-y rounded-xl border-0 bg-white/10 px-4 py-3 text-sm text-transparent caret-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#00A3E0]/50"
        style={{ WebkitTextFillColor: "transparent", backdropFilter: "blur(12px)" }}
        spellCheck={false}
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 rounded-xl px-4 py-3 text-sm leading-relaxed text-slate-100"
        aria-hidden
      >
        {value ? (
          <div className="whitespace-pre-wrap break-words">
            {segments.map((seg, i) =>
              seg.type === "clash" ? (
                <ClashSpan key={i} text={seg.text} reason={seg.reason ?? FALLBACK_TIP} />
              ) : (
                <span key={i}>{seg.text}</span>
              )
            )}
          </div>
        ) : (
          <span className="text-white/40">{placeholder}</span>
        )}
      </div>
    </div>
  );
}

function ClashSpan({ text, reason }: { text: string; reason: string }) {
  return (
    <span
      className="border-b-2 border-[#E4002B] border-dashed bg-[#E4002B]/15 px-0.5"
      title={reason}
    >
      {text}
    </span>
  );
}

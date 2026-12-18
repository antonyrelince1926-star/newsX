"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Layers } from "lucide-react";
import { ALL_INTERESTS, type Interest } from "@/types/news";
import { cn } from "@/lib/utils";

interface TopicSelectorProps {
  selected: Interest[];
  onChange: (next: Interest[]) => void;
}

/**
 * TopicSelector — visual multi-select dropdown in the header.
 *
 * Topic choices are stored locally and prioritise matching categories
 * in the news feed.
 */
export function TopicSelector({ selected, onChange }: TopicSelectorProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  // Close on Escape; restore focus to the trigger when dismissed.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = (topic: Interest) => {
    onChange(
      selected.includes(topic)
        ? selected.filter((t) => t !== topic)
        : [...selected, topic],
    );
  };

  const summary =
    selected.length === 0
      ? "All topics"
      : selected.length === 1
        ? selected[0]
        : `${selected.length} topics`;

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Topic selector. Currently ${summary}.`}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-base",
          "border-line bg-surface text-ink hover:bg-surface-hover",
          open && "bg-surface-hover",
        )}
      >
        <Layers className="h-4 w-4 text-muted" aria-hidden="true" />
        <span className="hidden sm:inline">{summary}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted transition-base",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          id={panelId}
          role="listbox"
          aria-multiselectable="true"
          aria-label="Topic selection"
          className={cn(
            "absolute right-0 z-40 mt-2 w-72 origin-top-right animate-fade-in",
            "rounded-2xl border border-line bg-surface p-3 shadow-elevated",
          )}
        >
          <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Select topics
          </p>
          <div className="grid grid-cols-2 gap-2">
            {ALL_INTERESTS.map((topic) => {
              const isOn = selected.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  role="option"
                  aria-selected={isOn}
                  onClick={() => toggle(topic)}
                  className={cn(
                    "relative flex h-10 items-center justify-between rounded-xl border px-3 text-sm font-medium transition-base",
                    isOn
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-surface text-ink hover:bg-surface-hover",
                  )}
                >
                  <span className="truncate">{topic}</span>
                  {isOn ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-3 px-1 text-[11px] leading-relaxed text-muted">
            Matching stories are prioritised in your feed.
          </p>
        </div>
      ) : null}
    </div>
  );
}
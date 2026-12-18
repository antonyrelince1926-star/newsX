"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import {
  ALL_INTERESTS,
  CATEGORY_FOCUS_OPTIONS,
  type Interest,
} from "@/types/news";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "newsx.interests.v1";

interface ProfilePopoverProps {
  isOpen: boolean;
  onClose: () => void;
  selected: Interest[];
  onSave: (next: Interest[]) => void;
  categoryFocus: Record<Interest, string[]>;
  onSaveCategoryFocus: (next: Record<Interest, string[]>) => void;
}

export function ProfilePopover({
  isOpen,
  onClose,
  selected,
  onSave,
  categoryFocus,
  onSaveCategoryFocus,
}: ProfilePopoverProps) {
  const [draft, setDraft] = useState<Interest[]>(selected);
  const [draftFocus, setDraftFocus] =
    useState<Record<Interest, string[]>>(categoryFocus);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // Sync the local draft whenever the popover opens.
  useEffect(() => {
    if (isOpen) {
      setDraft(selected);
      setDraftFocus(categoryFocus);
    }
  }, [isOpen, selected, categoryFocus]);

  // Close on Escape; restore focus to the opener is best-effort.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    // Focus the close button after mount for keyboard users.
    queueMicrotask(() => closeBtnRef.current?.focus());
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Lock body scroll while the overlay is open.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Click outside the dialog dismisses.
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  if (!isOpen) return null;

  const toggle = (interest: Interest) => {
    setDraft((curr) =>
      curr.includes(interest)
        ? curr.filter((i) => i !== interest)
        : [...curr, interest],
    );
  };

  const toggleFocus = (category: Interest, tag: string) => {
    setDraftFocus((curr) => {
      const existing = curr[category] ?? [];
      const nextTags = existing.includes(tag)
        ? existing.filter((t) => t !== tag)
        : [...existing, tag];
      return { ...curr, [category]: nextTags };
    });
  };

  const handleSave = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // localStorage may be disabled; the in-memory state still updates.
    }
    onSave(draft);
    onSaveCategoryFocus(draftFocus);
    onClose();
  };

  return (
    <div
      role="presentation"
      onMouseDown={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-3 py-4 backdrop-blur-sm sm:items-center sm:p-6"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
        aria-describedby="profile-description"
        className="w-full max-w-lg animate-fade-in rounded-2xl border border-line bg-surface shadow-elevated"
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
              Your Interests
            </p>
            <h2
              id="profile-title"
              className="text-xl font-bold tracking-tight text-ink"
            >
              Personalise NewsX
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition-base hover:bg-surface-hover hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-5">
          <div>
            <p
              id="profile-description"
              className="text-sm leading-relaxed text-muted"
            >
              Choose your primary sectors and category focus topics. Stories
              matching your preferences are ranked first in each category.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {ALL_INTERESTS.map((interest) => {
                const isOn = draft.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggle(interest)}
                    aria-pressed={isOn}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-base",
                      isOn
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-surface text-ink hover:bg-surface-hover",
                    )}
                  >
                    {isOn ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : null}
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>

          {ALL_INTERESTS.map((category) => (
            <div
              key={category}
              className="border-t border-hairline pt-4"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                {category} focus
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CATEGORY_FOCUS_OPTIONS[category].map((tag) => {
                  const isOn = (draftFocus[category] ?? []).includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleFocus(category, tag)}
                      aria-pressed={isOn}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-base",
                        isOn
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-line bg-surface text-ink hover:bg-surface-hover",
                      )}
                    >
                      {isOn ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-hairline bg-surface-muted px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink transition-base hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center rounded-full bg-brand px-4 text-sm font-medium text-white shadow-sm transition-base hover:bg-brand-hover"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
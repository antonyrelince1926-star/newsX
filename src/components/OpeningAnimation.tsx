"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * OpeningAnimation — Slack-inspired orbital-to-emblem-and-wordmark intro.
 *
 * Plays automatically whenever a user enters or refreshes the application.
 * Respects `prefers-reduced-motion` and lets users click to skip.
 */
export function OpeningAnimation() {
  const [phase, setPhase] = useState<"playing" | "exiting" | "done">("playing");

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const exitDelay = reduced ? 400 : 3350;
    const unmountDelay = reduced ? 700 : 4100;

    const exitTimer = window.setTimeout(() => {
      setPhase("exiting");
    }, exitDelay);

    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, unmountDelay);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      role="status"
      aria-label="Opening NewsX"
      onClick={() => setPhase("exiting")}
      className={cn(
        "newsx-intro-backdrop fixed inset-0 z-[100] flex cursor-pointer select-none items-center justify-center overflow-hidden transition-all duration-700 ease-out",
        phase === "exiting"
          ? "pointer-events-none scale-[1.02] opacity-0"
          : "scale-100 opacity-100",
      )}
    >
      <div className="newsx-intro-stage relative flex items-center justify-center">
        {/* Orbital 4-circle intro ring (morphs into emblem) */}
        <div className="newsx-intro-orbit" aria-hidden="true">
          {/* Top — Amber (AI Models) */}
          <div className="newsx-intro-orb newsx-intro-orb-top">
            <svg viewBox="0 0 80 80" className="h-full w-full">
              <circle cx="40" cy="40" r="40" fill="#ECB22E" />
              <path
                d="M12 52C26 36 44 62 68 32"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <circle cx="40" cy="28" r="10" fill="#FFFBEB" opacity="0.9" />
              <path
                d="M18 68C24 54 56 54 62 68"
                fill="#B45309"
                opacity="0.35"
              />
            </svg>
          </div>

          {/* Right — Crimson (Verification) */}
          <div className="newsx-intro-orb newsx-intro-orb-right">
            <svg viewBox="0 0 80 80" className="h-full w-full">
              <circle cx="40" cy="40" r="40" fill="#E01E5A" />
              <rect
                x="18"
                y="24"
                width="44"
                height="32"
                rx="8"
                fill="#FDA4AF"
                opacity="0.35"
              />
              <path
                d="M28 41L36 49L53 31"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Bottom — Cyan (Technology) */}
          <div className="newsx-intro-orb newsx-intro-orb-bottom">
            <svg viewBox="0 0 80 80" className="h-full w-full">
              <circle cx="40" cy="40" r="40" fill="#36C5F0" />
              <rect
                x="22"
                y="22"
                width="36"
                height="36"
                rx="9"
                fill="#E0F2FE"
                opacity="0.35"
              />
              <circle cx="40" cy="40" r="11" fill="#FFFFFF" opacity="0.92" />
              <path
                d="M40 16V24M40 56V64M16 40H24M56 40H64"
                stroke="#FFFFFF"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Left — Emerald (Insights) */}
          <div className="newsx-intro-orb newsx-intro-orb-left">
            <svg viewBox="0 0 80 80" className="h-full w-full">
              <circle cx="40" cy="40" r="40" fill="#2EB67D" />
              <rect
                x="20"
                y="42"
                width="10"
                height="18"
                rx="4"
                fill="#FFFFFF"
                opacity="0.88"
              />
              <rect
                x="35"
                y="30"
                width="10"
                height="30"
                rx="4"
                fill="#D1FAE5"
              />
              <rect
                x="50"
                y="20"
                width="10"
                height="40"
                rx="4"
                fill="#FFFFFF"
                opacity="0.95"
              />
            </svg>
          </div>
        </div>

        {/* Final geometric lockup: Emblem snaps left + Wordmark sweeps right */}
        <div className="newsx-intro-lockup flex items-center gap-4 sm:gap-6">
          <div className="newsx-intro-emblem shrink-0" aria-hidden="true">
            <svg
              viewBox="0 0 120 120"
              className="h-16 w-16 sm:h-20 sm:w-20"
            >
              {/* Top-left Cyan arm + droplet */}
              <g className="newsx-emblem-arm newsx-emblem-arm-1">
                <rect
                  x="22"
                  y="38"
                  width="34"
                  height="16"
                  rx="8"
                  fill="#36C5F0"
                />
                <path
                  d="M40 16H48C52.4 16 56 19.6 56 24V32H48C43.6 32 40 28.4 40 24V16Z"
                  fill="#36C5F0"
                />
              </g>
              {/* Top-right Emerald arm + droplet */}
              <g className="newsx-emblem-arm newsx-emblem-arm-2">
                <rect
                  x="64"
                  y="22"
                  width="16"
                  height="34"
                  rx="8"
                  fill="#2EB67D"
                />
                <path
                  d="M86 40V48C86 52.4 89.6 56 94 56H102V48C102 43.6 98.4 40 94 40H86Z"
                  fill="#2EB67D"
                />
              </g>
              {/* Bottom-right Amber arm + droplet */}
              <g className="newsx-emblem-arm newsx-emblem-arm-3">
                <rect
                  x="64"
                  y="64"
                  width="34"
                  height="16"
                  rx="8"
                  fill="#ECB22E"
                />
                <path
                  d="M80 86H72C67.6 86 64 89.6 64 94V102H72C76.4 102 80 98.4 80 94V86Z"
                  fill="#ECB22E"
                />
              </g>
              {/* Bottom-left Crimson arm + droplet */}
              <g className="newsx-emblem-arm newsx-emblem-arm-4">
                <rect
                  x="40"
                  y="64"
                  width="16"
                  height="34"
                  rx="8"
                  fill="#E01E5A"
                />
                <path
                  d="M34 80V72C34 67.6 30.4 64 26 64H18V72C18 76.4 21.6 80 26 80H34Z"
                  fill="#E01E5A"
                />
              </g>
            </svg>
          </div>

          <div className="newsx-intro-wordmark-mask overflow-hidden">
            <div className="newsx-intro-wordmark flex flex-col">
              <span className="newsx-wordmark text-5xl font-bold tracking-[-0.055em] text-white sm:text-6xl">
                NEWS<span className="text-[#E01E5A]">X</span>
              </span>
              <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
                The signal, in focus
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";

const PROGRESS_KEY = "mi_reading_progress";
const CONTINUE_KEY = "mi_continue";

export type ContinueItem = {
  slug: string;
  title: string;
  seriesTitle?: string | null;
  isFiction?: boolean;
  progress: number;
  updatedAt: number;
};

export function pushContinue(item: Omit<ContinueItem, "updatedAt" | "progress"> & { progress?: number }) {
  try {
    const raw = localStorage.getItem(CONTINUE_KEY);
    const list: ContinueItem[] = raw ? JSON.parse(raw) : [];
    const next: ContinueItem = {
      ...item,
      progress: item.progress ?? 0,
      updatedAt: Date.now(),
    };
    const filtered = [next, ...list.filter((x) => x.slug !== item.slug)].slice(0, 12);
    localStorage.setItem(CONTINUE_KEY, JSON.stringify(filtered));
  } catch {
    /* ignore */
  }
}

export function readContinue(): ContinueItem[] {
  try {
    const raw = localStorage.getItem(CONTINUE_KEY);
    return raw ? (JSON.parse(raw) as ContinueItem[]) : [];
  } catch {
    return [];
  }
}

export function ReadingProgress({
  slug,
  title,
  seriesTitle,
  isFiction,
}: {
  slug: string;
  title: string;
  seriesTitle?: string | null;
  isFiction?: boolean;
}) {
  useEffect(() => {
    const bar = document.getElementById("mi-progress-bar");
    function onScroll() {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      const pct = max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 0;
      if (bar) bar.style.width = `${pct}%`;
      if (pct > 5) {
        pushContinue({ slug, title, seriesTitle, isFiction, progress: pct });
      }
      try {
        localStorage.setItem(`${PROGRESS_KEY}:${slug}`, String(pct));
      } catch {
        /* ignore */
      }
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [slug, title, seriesTitle, isFiction]);

  return (
    <div className="fixed top-0 left-0 right-0 z-[60] h-1 bg-transparent pointer-events-none">
      <div id="mi-progress-bar" className="h-full bg-accent transition-[width] duration-150 ease-out" style={{ width: 0 }} />
    </div>
  );
}

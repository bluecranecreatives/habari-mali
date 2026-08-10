"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readContinue, type ContinueItem } from "@/components/engagement/reading-progress";

export function ContinueReadingRail() {
  const [items, setItems] = useState<ContinueItem[]>([]);

  useEffect(() => {
    setItems(readContinue().filter((x) => x.progress < 95).slice(0, 4));
  }, []);

  if (!items.length) return null;

  return (
    <section className="border border-line bg-paper-deep/50 p-5">
      <div className="eyebrow">Pick up where you left off</div>
      <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl">Continue reading</h2>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item.slug}>
            <Link href={`/article/${item.slug}`} className="group block">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="group-hover:text-teal-deep">
                  {item.isFiction ? (
                    <span className="text-accent text-[0.65rem] uppercase tracking-wider mr-2">Fiction</span>
                  ) : null}
                  {item.title}
                </span>
                <span className="text-xs text-muted shrink-0">{item.progress}%</span>
              </div>
              <div className="mt-1 h-1 bg-line">
                <div className="h-full bg-teal" style={{ width: `${item.progress}%` }} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

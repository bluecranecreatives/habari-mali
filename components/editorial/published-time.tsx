"use client";

import { useEffect, useState } from "react";
import { formatExactStamp, formatRelativeTime } from "@/lib/utils";

export function PublishedTime({
  date,
}: {
  date: Date | string | null | undefined;
}) {
  const [label, setLabel] = useState(() => formatRelativeTime(date));

  useEffect(() => {
    const tick = () => setLabel(formatRelativeTime(date));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [date]);

  if (!date || !label) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return null;

  return (
    <time dateTime={d.toISOString()} title={formatExactStamp(d) || undefined}>
      {label}
    </time>
  );
}

"use client";

import { useEffect } from "react";

export function AnalyticsBeacon({
  path,
  articleId,
}: {
  path: string;
  articleId?: string;
}) {
  useEffect(() => {
    const sessionId =
      typeof window !== "undefined"
        ? localStorage.getItem("mi_sid") ||
          (() => {
            const id = crypto.randomUUID();
            localStorage.setItem("mi_sid", id);
            return id;
          })()
        : undefined;

    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "page_view",
        path,
        articleId,
        sessionId,
        referrer: document.referrer || undefined,
      }),
      keepalive: true,
    });
  }, [path, articleId]);

  return null;
}

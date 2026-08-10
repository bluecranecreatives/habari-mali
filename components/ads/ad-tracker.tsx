"use client";

import { useEffect, useRef } from "react";

export function AdTracker({
  adId,
  targetUrl,
  children,
}: {
  adId: string;
  targetUrl?: string | null;
  children: React.ReactNode;
}) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void fetch("/api/ads/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "impression",
        adId,
        path: window.location.pathname,
      }),
      keepalive: true,
    });
  }, [adId]);

  async function onClick(e: React.MouseEvent) {
    if (!targetUrl) return;
    e.preventDefault();
    try {
      await fetch("/api/ads/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "click",
          adId,
          path: window.location.pathname,
        }),
        keepalive: true,
      });
    } catch {
      // still navigate
    }
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }

  if (!targetUrl) return <>{children}</>;

  return (
    <div onClick={onClick} onKeyDown={() => undefined} role="presentation" className="cursor-pointer">
      {children}
    </div>
  );
}

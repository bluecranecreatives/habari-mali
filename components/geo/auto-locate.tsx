"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const SESSION_KEY = "mi_autolocate_tried";

/**
 * Silently detects country via IP (and optional browser GPS) once,
 * then refreshes so local + international desks mix automatically.
 */
export function AutoLocate({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const ran = useRef(false);

  useEffect(() => {
    if (!enabled || ran.current) return;
    if (typeof window === "undefined") return;
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") return;
    } catch {
      /* ignore */
    }
    ran.current = true;

    let cancelled = false;

    async function applyDetect(url: string) {
      const res = await fetch(url, { method: "GET" });
      if (!res.ok) return false;
      const data = (await res.json()) as { detected?: boolean; country?: string | null };
      return Boolean(data.detected && data.country);
    }

    async function run() {
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        /* ignore */
      }

      // Prefer coarse GPS when permission already granted; otherwise IP (no prompt)
      const tryGps = () =>
        new Promise<boolean>((resolve) => {
          if (!navigator.geolocation) {
            resolve(false);
            return;
          }
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              try {
                const ok = await applyDetect(
                  `/api/location?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`,
                );
                resolve(ok);
              } catch {
                resolve(false);
              }
            },
            () => resolve(false),
            { enableHighAccuracy: false, timeout: 6000, maximumAge: 600_000 },
          );
        });

      let ok = false;
      // Only prompt for GPS if Permissions API says granted; else silent IP
      try {
        const perm = await navigator.permissions?.query?.({ name: "geolocation" as PermissionName });
        if (perm?.state === "granted") {
          ok = await tryGps();
        }
      } catch {
        /* Permissions API unavailable */
      }

      if (!ok && !cancelled) {
        ok = await applyDetect("/api/location");
      }

      if (ok && !cancelled) {
        router.refresh();
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [enabled, router]);

  return null;
}

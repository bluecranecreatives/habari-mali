"use client";

import { useEffect, useState } from "react";

export function InstallAppPrompt() {
  const [deferred, setDeferred] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onBip(e: Event) {
      e.preventDefault();
      const ev = e as Event & { prompt: () => Promise<void> };
      setDeferred({ prompt: () => ev.prompt() });
      try {
        if (localStorage.getItem("mi_pwa_dismiss") === "1") return;
      } catch {
        /* ignore */
      }
      setVisible(true);
    }
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  if (!visible || !deferred) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 z-50 md:w-80 border border-line bg-paper shadow-lg p-4">
      <div className="font-[family-name:var(--font-display)] text-lg">Install Habari Mali</div>
      <p className="mt-1 text-sm text-muted">
        Add the app to your home screen — faster launches, offline shell, binge-ready fiction.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className="bg-ink text-paper px-3 py-1.5 text-xs uppercase tracking-wider"
          onClick={async () => {
            await deferred.prompt();
            setVisible(false);
          }}
        >
          Install
        </button>
        <button
          type="button"
          className="border border-line px-3 py-1.5 text-xs uppercase tracking-wider"
          onClick={() => {
            try {
              localStorage.setItem("mi_pwa_dismiss", "1");
            } catch {
              /* ignore */
            }
            setVisible(false);
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}

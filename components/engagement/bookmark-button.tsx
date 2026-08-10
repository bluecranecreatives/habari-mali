"use client";

import { useEffect, useState } from "react";

const KEY = "mi_bookmarks";

export function BookmarkButton({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const list: { slug: string }[] = raw ? JSON.parse(raw) : [];
      setSaved(list.some((x) => x.slug === slug));
    } catch {
      /* ignore */
    }
  }, [slug]);

  function toggle() {
    try {
      const raw = localStorage.getItem(KEY);
      let list: { slug: string; title: string; at: number }[] = raw ? JSON.parse(raw) : [];
      if (list.some((x) => x.slug === slug)) {
        list = list.filter((x) => x.slug !== slug);
        setSaved(false);
      } else {
        list = [{ slug, title, at: Date.now() }, ...list].slice(0, 40);
        setSaved(true);
      }
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="border border-line px-3 py-1.5 text-xs uppercase tracking-wider hover:border-teal"
      aria-pressed={saved}
    >
      {saved ? "Saved" : "Save for later"}
    </button>
  );
}

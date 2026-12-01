"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function MobileMenu({
  items,
  label = "Menu",
}: {
  items: { href: string; label: string }[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open menu"
          className="md:hidden rounded-none bg-transparent hover:bg-transparent text-ink"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85vw] max-w-sm border-line bg-paper p-0" data-lenis-prevent>
        <SheetHeader className="border-b border-line px-5 py-4">
          <SheetTitle className="font-[family-name:var(--font-display)] text-xl">{label}</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
        </SheetHeader>
        <nav className="overflow-y-auto px-5 pb-6">
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={`${item.href}-${item.label}`}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block py-3 text-sm tracking-wide hover:text-teal-deep"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild className="mt-6 w-full rounded-none">
            <Link href="/newsletter" onClick={() => setOpen(false)}>
              Subscribe
            </Link>
          </Button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

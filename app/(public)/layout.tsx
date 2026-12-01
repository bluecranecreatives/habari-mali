import { SiteFooter, SiteHeader } from "@/components/layout/site-chrome";
import { SiteMotion } from "@/components/motion/site-motion";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[70vh]">{children}</main>
      <SiteFooter />
    </>
  );
}

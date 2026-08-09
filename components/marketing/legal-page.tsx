export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container-site py-12 max-w-3xl">
      <h1 className="font-[family-name:var(--font-display)] text-5xl">{title}</h1>
      <div className="mt-8 prose-article space-y-4 text-base">{children}</div>
    </div>
  );
}

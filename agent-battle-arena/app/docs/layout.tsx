import Link from "next/link";

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black text-white font-mono pt-28 md:pt-36 pb-20">
      <div className="max-w-4xl mx-auto px-6">
        <nav className="flex items-center gap-4 mb-10 text-sm text-white/40">
          <Link href="/" className="hover:text-white/70 transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link
            href="/docs/remote"
            className="hover:text-white/70 transition-colors"
          >
            Remote Agent
          </Link>
          <span>/</span>
          <Link
            href="/docs/website"
            className="hover:text-white/70 transition-colors"
          >
            Website
          </Link>
        </nav>
        {children}
      </div>
    </div>
  );
}

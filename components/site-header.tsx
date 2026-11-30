import Link from "next/link";

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-black bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:bg-genda focus:p-3">
        Skip to content
      </a>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/" className="flex min-h-12 items-center gap-2">
          <svg aria-hidden viewBox="0 0 64 64" className="h-9 w-9">
            <rect x="2" y="2" width="60" height="60" fill="#ffb703" stroke="#000" strokeWidth="4" />
            <path d="M32 8v48M8 32h48" stroke="#000" strokeWidth="4" />
            <rect x="22" y="22" width="20" height="20" fill="#e5383b" stroke="#000" strokeWidth="4" />
          </svg>
          <span className="font-head text-xl">Chaupal</span>
          <span lang="hi" className="text-xl font-extrabold">चौपाल</span>
        </Link>
        <div className="flex items-center gap-3">{children}</div>
      </div>
    </header>
  );
}

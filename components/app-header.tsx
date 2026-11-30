import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

const links = [
  { href: "/dashboard", en: "Home", hi: "घर" },
  { href: "/rangoli", en: "Rangoli", hi: "रंगोली" },
  { href: "/family", en: "Family", hi: "परिवार" },
];

export function AppHeader() {
  return (
    <SiteHeader>
      <ul className="hidden items-center gap-1 md:flex">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="flex min-h-12 items-center gap-2 px-3 text-lg font-semibold hover:underline">
              {l.en} <span lang="hi" className="text-muted-foreground">{l.hi}</span>
            </Link>
          </li>
        ))}
      </ul>
      <UserButton />
    </SiteHeader>
  );
}

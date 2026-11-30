"use client";

import { Crown, Flower2, Home, Menu, UserRound, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n/i18n-provider";

const items = [
  { href: "/dashboard", key: "nav.home", hi: "घर", Icon: Home },
  { href: "/play/new", key: "nav.play", hi: "शतरंज", Icon: Crown },
  { href: "/rangoli", key: "nav.rangoli", hi: "रंगोली", Icon: Flower2 },
  { href: "/family", key: "nav.family", hi: "परिवार", Icon: Users },
  { href: "/account", key: "nav.account", hi: "मेरा खाता", Icon: UserRound },
] as const;

export function NavMenu() {
  const [open, setOpen] = useState(false);
  const { t, lang } = useI18n();
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!panel.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="main-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-12 items-center gap-2 border-[3px] border-black px-3 font-head shadow-md transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${open ? "bg-genda" : "bg-white"}`}
      >
        {open ? <X className="size-6" /> : <Menu className="size-6" />}
        <span className="hidden sm:inline">{t("nav.menu")}</span>
      </button>

      {open && (
        <div
          ref={panel}
          id="main-menu"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-72 overflow-hidden border-[3px] border-black bg-white shadow-xl"
        >
          <nav aria-label="Main">
            <ul className="divide-y-[3px] divide-black">
              {items.map(({ href, key, hi, Icon }) => {
                const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href.replace("/new", "")));
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={`flex min-h-14 items-center gap-3 px-4 text-lg font-semibold hover:bg-haldi focus-visible:bg-haldi ${active ? "bg-genda" : ""}`}
                    >
                      <Icon className="size-6 shrink-0" aria-hidden />
                      <span>{t(key)}</span>
                      {lang === "en-IN" && <span lang="hi" className="ml-auto text-base text-muted-foreground">{hi}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}

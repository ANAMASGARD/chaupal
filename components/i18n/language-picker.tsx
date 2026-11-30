"use client";

import { Check, Languages, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LANGUAGES } from "@/lib/i18n/languages";
import { useI18n } from "./i18n-provider";

export function LanguagePicker({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { lang, setLang, t, loading } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((l) => l.code === lang)!;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${t("nav.language")}: ${current.name}`}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-12 items-center gap-2 border-[3px] border-black px-3 font-semibold shadow-md transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
          tone === "dark" ? "bg-genda text-black" : "bg-white"
        }`}
      >
        {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Languages className="size-5" aria-hidden />}
        <span>{current.native}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[min(92vw,34rem)] overflow-hidden border-[3px] border-black bg-white p-3 text-black shadow-xl">
          <p className="mb-2 px-1 font-head text-lg">{t("nav.language")}</p>
          <ul role="listbox" aria-label={t("nav.language")} className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
            {LANGUAGES.map((l) => {
              const selected = l.code === lang;
              return (
                <li key={l.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setLang(l.code);
                      setOpen(false);
                    }}
                    className={`flex min-h-14 w-full flex-col items-start justify-center border-2 border-black px-3 py-1 text-left hover:bg-haldi ${selected ? "bg-genda" : "bg-white"}`}
                  >
                    <span className="flex w-full items-center justify-between text-lg font-semibold leading-tight">
                      {l.native} {selected && <Check className="size-4" aria-hidden />}
                    </span>
                    <span className="text-xs text-muted-foreground">{l.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 px-1 text-xs text-muted-foreground">Translated by Sarvam AI</p>
        </div>
      )}
    </div>
  );
}

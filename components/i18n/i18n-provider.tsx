"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { LANGUAGES, isLanguage, type LanguageCode } from "@/lib/i18n/languages";
import { STRINGS, type StringKey } from "@/lib/i18n/strings";
import { PageTranslator } from "./page-translator";

type I18n = {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (key: StringKey) => string;
  loading: boolean;
};

const STORAGE_KEY = "chaupal_lang";
const Ctx = createContext<I18n>({ lang: "en-IN", setLang: () => {}, t: (k) => STRINGS[k], loading: false });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>("en-IN");
  const [dict, setDict] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [pageBusy, setPageBusy] = useState(false);

  const load = useCallback(async (next: LanguageCode) => {
    if (next === "en-IN") {
      setDict({});
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/i18n/${next}`);
      if (res.ok) setDict((await res.json()).strings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && isLanguage(saved) && saved !== "en-IN") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a saved preference after hydration
      setLangState(saved);
      void load(saved);
    }
  }, [load]);

  useEffect(() => {
    const meta = LANGUAGES.find((l) => l.code === lang);
    document.documentElement.lang = lang.split("-")[0];
    document.documentElement.dir = meta && "rtl" in meta && meta.rtl ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback(
    (next: LanguageCode) => {
      setLangState(next);
      localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; samesite=lax`;
      void load(next);
    },
    [load],
  );

  const t = useCallback((key: StringKey) => dict[key] ?? STRINGS[key], [dict]);

  return (
    <Ctx.Provider value={{ lang, setLang, t, loading: loading || pageBusy }}>
      {children}
      <PageTranslator lang={lang} onBusy={setPageBusy} />
    </Ctx.Provider>
  );
}

export function useI18n() {
  return useContext(Ctx);
}

/** Translated UI text; usable from server components. */
export function T({ k }: { k: StringKey }) {
  return <>{useI18n().t(k)}</>;
}

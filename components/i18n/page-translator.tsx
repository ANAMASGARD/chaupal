"use client";

import { useEffect, useRef } from "react";
import { shouldTranslate } from "@/lib/i18n/eligible";
import type { LanguageCode } from "@/lib/i18n/languages";

const ATTRS = ["placeholder", "aria-label", "title"] as const;
const SKIP =
  '[translate="no"], script, style, noscript, textarea, code, svg, [contenteditable="true"], .cl-rootBox, .cl-userButton-popover, [data-nextjs-dialog-overlay], nextjs-portal';
const BATCH = 40;

type Rec = { original: string; translated: string };

/**
 * Translates every visible string on the current page into the chosen language through
 * /api/i18n/page (Sarvam, cached server-side) and keeps doing so as the page changes.
 * Original text is remembered so switching back to English restores it exactly.
 */
export function PageTranslator({ lang, onBusy }: { lang: LanguageCode; onBusy: (busy: boolean) => void }) {
  const busyRef = useRef(onBusy);
  useEffect(() => {
    busyRef.current = onBusy;
  });

  useEffect(() => {
    if (lang === "en-IN") return;

    const texts = new Map<Text, Rec>();
    const attrs = new Map<Element, Record<string, Rec>>();
    const cache = new Map<string, string>();
    const inflight = new Set<string>();
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = 0;

    const skipped = (el: Element | null) => !el || Boolean(el.closest(SKIP));

    const collect = () => {
      const found: { node?: Text; el?: Element; attr?: string; text: string }[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        const rec = texts.get(n);
        if (rec && n.nodeValue === rec.translated) continue;
        if (skipped(n.parentElement) || !shouldTranslate(n.nodeValue ?? "")) continue;
        found.push({ node: n, text: n.nodeValue ?? "" });
      }
      for (const el of document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(","))) {
        if (skipped(el)) continue;
        for (const attr of ATTRS) {
          const value = el.getAttribute(attr);
          if (!value) continue;
          const rec = attrs.get(el)?.[attr];
          if (rec && value === rec.translated) continue;
          if (shouldTranslate(value)) found.push({ el, attr, text: value });
        }
      }
      return found;
    };

    const apply = (items: ReturnType<typeof collect>) => {
      observer.disconnect();
      for (const item of items) {
        const translated = cache.get(item.text.trim());
        if (!translated) continue;
        const lead = item.text.match(/^\s*/)?.[0] ?? "";
        const trail = item.text.match(/\s*$/)?.[0] ?? "";
        const value = lead + translated + trail;
        if (item.node?.isConnected) {
          texts.set(item.node, { original: item.text, translated: value });
          item.node.nodeValue = value;
        } else if (item.el?.isConnected && item.attr) {
          const rec = attrs.get(item.el) ?? {};
          rec[item.attr] = { original: item.text, translated: value };
          attrs.set(item.el, rec);
          item.el.setAttribute(item.attr, value);
        }
      }
      connect();
    };

    const run = async () => {
      const items = collect();
      const need = [...new Set(items.map((i) => i.text.trim()))].filter((t) => !cache.has(t) && !inflight.has(t));
      if (need.length) {
        for (let i = 0; i < need.length; i += BATCH) {
          const batch = need.slice(i, i + BATCH);
          batch.forEach((t) => inflight.add(t));
          pending++;
          busyRef.current(true);
          try {
            const res = await fetch("/api/i18n/page", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ lang, texts: batch }),
            });
            if (res.ok) {
              const { translations } = (await res.json()) as { translations: Record<string, string> };
              for (const [k, v] of Object.entries(translations)) cache.set(k, v);
            }
          } catch {
            /* offline or signed out: leave the English text in place */
          } finally {
            batch.forEach((t) => inflight.delete(t));
            if (--pending === 0) busyRef.current(false);
          }
          if (!alive) return;
          apply(collect());
        }
      }
      if (alive) apply(items.length ? collect() : items);
    };

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 200);
    };

    const observer = new MutationObserver(schedule);
    const connect = () =>
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [...ATTRS],
      });

    connect();
    schedule();

    return () => {
      alive = false;
      clearTimeout(timer);
      observer.disconnect();
      for (const [node, rec] of texts) if (node.isConnected && node.nodeValue === rec.translated) node.nodeValue = rec.original;
      for (const [el, recs] of attrs) {
        if (!el.isConnected) continue;
        for (const [attr, rec] of Object.entries(recs)) if (el.getAttribute(attr) === rec.translated) el.setAttribute(attr, rec.original);
      }
      busyRef.current(false);
    };
  }, [lang]);

  return null;
}

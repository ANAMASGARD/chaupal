"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export const SHARE_EVENT = "chaupal:share";
export const RANGOLI_SVG_ID = "rangoli-svg";

type Share = {
  id: string;
  kind: string;
  status: string;
  text: string;
  hasImage: boolean;
  needsImage: boolean;
  destination: string | null;
};

async function post(name: string, input: unknown) {
  const res = await fetch(`/api/actions/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
  return body;
}

async function svgToPngBase64(svg: SVGSVGElement) {
  const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 900;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff1c9";
  ctx.fillRect(0, 0, 900, 900);
  ctx.drawImage(img, 0, 0, 900, 900);
  return canvas.toDataURL("image/png").split(",")[1];
}

export function requestShare(shareId: string) {
  window.dispatchEvent(new CustomEvent(SHARE_EVENT, { detail: shareId }));
}

export function ConsentCard() {
  const [share, setShare] = useState<Share | null>(null);
  const [result, setResult] = useState<{ text: string; fallback?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (id: string) => {
    setResult(null);
    setError("");
    let next: Share = await post("get_share", { shareId: id });
    if (next.status === "pending" && next.needsImage) {
      const svg = document.getElementById(RANGOLI_SVG_ID) as SVGSVGElement | null;
      if (svg) {
        await post("attach_share_image", { shareId: id, png: await svgToPngBase64(svg) });
        next = await post("get_share", { shareId: id });
      }
    }
    setShare(next.status === "pending" ? next : null);
  }, []);

  useEffect(() => {
    const onShare = (e: Event) => void load((e as CustomEvent<string>).detail).catch((err) => setError(err.message));
    window.addEventListener(SHARE_EVENT, onShare);
    return () => window.removeEventListener(SHARE_EVENT, onShare);
  }, [load]);

  const decide = async (yes: boolean) => {
    if (!share) return;
    setBusy(true);
    try {
      const body = await post(yes ? "confirm_share" : "cancel_share", { shareId: share.id });
      setResult({ text: body.outcome, fallback: body.fallbackText });
      setShare(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!share && !result && !error) return null;

  return (
    <div role="dialog" aria-label="Share with family?" className="mx-auto mb-3 max-w-2xl border-[3px] border-black bg-white p-5 shadow-xl">
      {share && (
        <>
          <p className="font-head text-2xl">
            Send to {share.destination ?? "family"}? <span lang="hi" className="font-hindi font-extrabold">परिवार को भेजें?</span>
          </p>
          <p className="mt-2 whitespace-pre-line text-lg">{share.text}</p>
          {share.kind === "rangoli" && <p className="text-base text-muted-foreground">{share.hasImage ? "With your rangoli picture." : "The picture is attached when you open the rangoli page."}</p>}
          {!share.destination && <p className="mt-1 text-base text-muted-foreground">Telegram isn&apos;t connected yet — you&apos;ll get the text to share yourself.</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button size="xl" disabled={busy} onClick={() => decide(true)}>
              <span lang="hi">हाँ, भेजो</span> · Yes
            </Button>
            <Button size="xl" variant="outline" className="bg-white" disabled={busy} onClick={() => decide(false)}>
              <span lang="hi">मत भेजो</span> · No
            </Button>
          </div>
        </>
      )}
      {result && (
        <div className="flex flex-col gap-3">
          <p role="status" className="font-head text-xl">{result.text}</p>
          {result.fallback && (
            <Button
              variant="outline"
              className="w-fit bg-white"
              onClick={async () => {
                if (navigator.share) await navigator.share({ text: result.fallback }).catch(() => {});
                else await navigator.clipboard.writeText(result.fallback!);
              }}
            >
              Share the text myself
            </Button>
          )}
          <Button variant="ghost" className="w-fit" onClick={() => setResult(null)}>Close</Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 font-semibold text-sindoor">
          {error} <button className="underline" onClick={() => setError("")}>Close</button>
        </p>
      )}
    </div>
  );
}

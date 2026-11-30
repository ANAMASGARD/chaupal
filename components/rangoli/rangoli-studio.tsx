"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { REFRESH_EVENT } from "@/components/chess/game-room";
import { RANGOLI_SVG_ID, requestShare } from "@/components/share/consent-card";
import { Button } from "@/components/ui/button";
import { COLORS, type ColorName } from "@/lib/rangoli/colors";
import { REGION_LABELS, generateRangoli, type RangoliDesign, type Region } from "@/lib/rangoli/generator";

type View = { design: RangoliDesign; fills: Record<string, string>; revision: number };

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

export function RangoliStudio({ initial }: { initial: View }) {
  const [view, setView] = useState(initial);
  const [color, setColor] = useState<ColorName>("yellow");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const shapes = useMemo(() => generateRangoli(view.design), [view.design]);

  const reload = useCallback(async () => setView(await post("get_rangoli", {})), []);

  useEffect(() => {
    const onRefresh = () => void reload().catch(() => {});
    window.addEventListener(REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(REFRESH_EVENT, onRefresh);
  }, [reload]);

  const act = async (name: string, input: Record<string, unknown>) => {
    setBusy(true);
    setMessage("");
    try {
      const next = await post(name, { ...input, expectedRevision: view.revision });
      setView(next);
    } catch (e) {
      setMessage((e as Error).message);
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const fill = (region: Region) => act("fill_rangoli_regions", { fills: [{ region, color }] });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <div className="mx-auto aspect-square w-full max-w-[36rem] border-[3px] border-black bg-haldi shadow-xl">
          <svg id={RANGOLI_SVG_ID} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="Your rangoli" className="h-full w-full">
            <rect width="600" height="600" fill="#fff1c9" />
            {shapes.map((s, i) => {
              const filled = view.fills[s.region] as ColorName | undefined;
              return (
                <path
                  key={i}
                  d={s.d}
                  fillRule="evenodd"
                  fill={filled ? COLORS[filled].hex : "#ffffff"}
                  stroke="#000"
                  strokeWidth={3}
                  strokeLinejoin="round"
                  className="cursor-pointer"
                  onClick={() => !busy && fill(s.region)}
                >
                  <title>{REGION_LABELS[s.region].en}</title>
                </path>
              );
            })}
          </svg>
        </div>
        {message && <p role="alert" className="mt-4 border-[3px] border-black bg-sindoor px-5 py-3 text-lg">{message}</p>}
      </div>

      <aside className="flex flex-col gap-5">
        <fieldset className="border-[3px] border-black bg-white p-5">
          <legend className="px-2 font-head text-xl">Colour <span lang="hi" className="font-hindi">रंग</span></legend>
          <div className="grid grid-cols-3 gap-3">
            {(Object.keys(COLORS) as ColorName[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={color === c}
                onClick={() => setColor(c)}
                className={`flex min-h-16 flex-col items-center justify-center border-[3px] border-black text-sm font-semibold ${color === c ? "shadow-none ring-4 ring-neel ring-offset-2" : "shadow-md"}`}
                style={{ backgroundColor: COLORS[c].hex, color: ["blue", "purple", "teal", "red"].includes(c) ? "#fff" : "#000" }}
              >
                <span lang="hi" className="font-hindi text-base">{COLORS[c].hi}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-base">Tap a part of the rangoli to colour it — or just say “बीच में पीला, बाहर लाल”.</p>
        </fieldset>

        <div className="border-[3px] border-black bg-white p-5">
          <p className="font-head text-xl">Pattern <span lang="hi" className="font-hindi">डिज़ाइन</span></p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(["lotus", "leaf", "drop"] as const).map((p) => (
              <Button key={p} size="default" variant={view.design.petal === p ? "default" : "outline"} className="bg-white data-[variant=default]:bg-primary" disabled={busy} onClick={() => act("set_rangoli_design", { symmetry: view.design.symmetry, petal: p })}>
                {p}
              </Button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {([6, 8, 10, 12] as const).map((n) => (
              <Button key={n} variant={view.design.symmetry === n ? "default" : "outline"} className="bg-white data-[variant=default]:bg-primary" disabled={busy} onClick={() => act("set_rangoli_design", { symmetry: n, petal: view.design.petal })}>
                {n}
              </Button>
            ))}
          </div>
        </div>

        <Button
          size="xl"
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            try {
              const share = await post("share_to_family", { kind: "rangoli" });
              requestShare(share.shareId);
            } catch (e) {
              setMessage((e as Error).message);
            }
          }}
        >
          Show the family <span lang="hi">परिवार को दिखाएँ</span>
        </Button>
        <Button variant="outline" className="bg-white" disabled={busy} onClick={() => act("clear_rangoli", {})}>
          Start over
        </Button>
      </aside>
    </div>
  );
}

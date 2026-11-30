"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

async function post(name: string) {
  const res = await fetch(`/api/actions/${name}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
  return body;
}

export function TelegramLink({ configured, linkedTo }: { configured: boolean; linkedTo: string | null }) {
  const router = useRouter();
  const [links, setLinks] = useState<{ chatUrl: string; groupUrl: string } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!configured) {
    return (
      <p className="text-lg">
        Telegram isn&apos;t set up on this server yet. You can still share invite links — Chaupal gives you the text to send
        yourself.
      </p>
    );
  }

  if (linkedTo) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-xl">Connected to <strong>{linkedTo}</strong>.</p>
        <Button variant="outline" className="bg-white" disabled={busy} onClick={() => run(async () => { await post("disconnect_telegram"); router.refresh(); })}>
          Disconnect
        </Button>
        {message && <p role="alert" className="w-full text-sindoor">{message}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {!links ? (
        <Button size="xl" className="w-fit" disabled={busy} onClick={() => run(async () => setLinks(await post("start_telegram_link")))}>
          Connect Telegram <span lang="hi">टेलीग्राम जोड़ें</span>
        </Button>
      ) : (
        <>
          <p className="text-lg">Open one of these in Telegram and press Start. The link works once, for 15 minutes.</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="xl" variant="secondary">
              <a href={links.groupUrl} target="_blank" rel="noreferrer">Add to the family group</a>
            </Button>
            <Button asChild size="xl" variant="outline" className="bg-white">
              <a href={links.chatUrl} target="_blank" rel="noreferrer">Just my own chat</a>
            </Button>
          </div>
          <Button
            size="xl"
            className="w-fit"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const r = await post("check_telegram_link");
                if (r.linked) router.refresh();
                else setMessage("Not yet — press Start in Telegram, then try again.");
              })
            }
          >
            I pressed Start
          </Button>
        </>
      )}
      {message && <p role="alert" className="text-lg font-semibold text-sindoor">{message}</p>}
    </div>
  );
}

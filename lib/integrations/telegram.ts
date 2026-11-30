import "server-only";

export function telegramConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_USERNAME);
}

export function botUsername() {
  return process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "") ?? "";
}

async function call<T>(method: string, body: FormData | Record<string, unknown>): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Telegram is not configured.");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    ...(body instanceof FormData
      ? { body }
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json().catch(() => null);
  if (!json?.ok) throw new Error(json?.description ?? `Telegram ${method} failed (${res.status})`);
  return json.result as T;
}

export type TelegramUpdate = {
  update_id: number;
  message?: { text?: string; date: number; chat: { id: number; title?: string; first_name?: string; type: string } };
};

export function getUpdates() {
  return call<TelegramUpdate[]>("getUpdates", { allowed_updates: ["message"], limit: 100 });
}

export function sendMessage(chatId: string, text: string) {
  return call<{ message_id: number }>("sendMessage", { chat_id: chatId, text, link_preview_options: { is_disabled: false } });
}

export function sendPhoto(chatId: string, png: Uint8Array, caption: string) {
  const form = new FormData();
  form.append("chat_id", chatId);
  form.append("caption", caption);
  form.append("photo", new Blob([png as BlobPart], { type: "image/png" }), "chaupal.png");
  return call<{ message_id: number }>("sendPhoto", form);
}

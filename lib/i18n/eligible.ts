import { STRINGS } from "./strings";

const DICTIONARY = new Set<string>(Object.values(STRINGS));
const SAN = /^(?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|O-O(?:-O)?[+#]?)$/;

export const MAX_TEXT = 300;

/** Whether a visible string should be sent for translation. Pure so it can be tested. */
export function shouldTranslate(raw: string) {
  const text = raw.trim();
  if (text.length < 2 || text.length > MAX_TEXT) return false;
  if (!/[A-Za-z]{2,}/.test(text)) return false; // already non-Latin, or numbers/symbols only
  if (DICTIONARY.has(text)) return false; // handled by the cached dictionary
  if (/^(https?:\/\/|www\.)\S+$/i.test(text)) return false;
  if (/^\S+@\S+\.\S+$/.test(text)) return false;
  if (SAN.test(text)) return false; // chess moves and squares
  return true;
}

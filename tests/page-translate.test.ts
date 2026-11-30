import { describe, expect, it } from "vitest";
import { shouldTranslate } from "@/lib/i18n/eligible";
import { STRINGS } from "@/lib/i18n/strings";

describe("shouldTranslate", () => {
  it("translates ordinary English UI text", () => {
    expect(shouldTranslate("Waiting for your family member to join.")).toBe(true);
    expect(shouldTranslate("  Copy invite link ")).toBe(true);
  });

  it("leaves chess notation, URLs, numbers and non-Latin text alone", () => {
    for (const t of ["Nf3", "e4", "Qxd5+", "O-O", "http://localhost:3000/join/abc", "12", "1.", "हार मानें", "a@b.com"]) {
      expect(shouldTranslate(t), t).toBe(false);
    }
  });

  it("skips dictionary strings, which are cached separately", () => {
    expect(shouldTranslate(STRINGS["hero.title"])).toBe(false);
  });
});

import { NextResponse } from "next/server";
import { isLanguage } from "@/lib/i18n/languages";
import { getTranslations } from "@/lib/i18n/translate";

export async function GET(_request: Request, { params }: RouteContext<"/api/i18n/[lang]">) {
  const { lang } = await params;
  if (!isLanguage(lang)) return NextResponse.json({ error: "Unsupported language" }, { status: 404 });
  const strings = await getTranslations(lang);
  return NextResponse.json({ lang, strings }, { headers: { "Cache-Control": "public, max-age=300" } });
}

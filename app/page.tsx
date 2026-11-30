import { Crown, Flower2, Mic, ShieldCheck, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { T } from "@/components/i18n/i18n-provider";
import { HeroChess } from "@/components/landing/hero-chess";
import { LandingHeader } from "@/components/landing/landing-header";
import { Button } from "@/components/ui/button";
import { LANGUAGES } from "@/lib/i18n/languages";

const steps = [
  { title: "how.1.title", body: "how.1.body", Icon: Mic, tone: "bg-sindoor" },
  { title: "how.2.title", body: "how.2.body", Icon: Sparkles, tone: "bg-genda" },
  { title: "how.3.title", body: "how.3.body", Icon: Users, tone: "bg-mor text-white" },
] as const;

export default function Home() {
  return (
    <>
      <LandingHeader />
      <main id="main" className="flex-1">
        <section className="relative overflow-hidden border-b-[3px] border-black bg-[#1b2160] text-white">
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(#fff1c9_1px,transparent_1px)] [background-size:28px_28px]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 pb-12 pt-10 lg:grid-cols-[1fr_1.15fr] lg:pb-16 lg:pt-14">
            <div className="min-w-0">
              <p className="mb-4 inline-flex items-center gap-2 border-2 border-black bg-genda px-3 py-1 text-base font-semibold text-black shadow-md">
                <span aria-hidden>🪔</span> <T k="hero.kicker" />
              </p>
              <h1 className="text-5xl text-haldi sm:text-6xl">
                <T k="hero.title" />
              </h1>
              <p className="mt-5 max-w-[36ch] text-xl text-white/90">
                <T k="hero.body" />
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button asChild size="xl">
                  <Link href="/dashboard"><T k="cta.primary" /></Link>
                </Button>
                <Button asChild size="xl" variant="outline" className="bg-white text-black">
                  <Link href="#how"><T k="cta.secondary" /></Link>
                </Button>
              </div>
            </div>
            <HeroChess />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="max-w-[20ch] text-4xl"><T k="how.title" /></h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map(({ title, body, Icon, tone }, i) => (
              <li key={title} className="relative border-[3px] border-black bg-white p-6 shadow-lg">
                <span className="absolute right-5 top-4 font-head text-5xl text-black/10" aria-hidden>{i + 1}</span>
                <span className={`flex h-14 w-14 items-center justify-center border-[3px] border-black ${tone}`}>
                  <Icon className="size-7" aria-hidden />
                </span>
                <h3 className="mt-5 text-2xl"><T k={title} /></h3>
                <p className="mt-2 text-lg"><T k={body} /></p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 md:grid-cols-2">
          <article className="border-[3px] border-black bg-mor p-8 text-white shadow-xl">
            <Crown className="size-10" aria-hidden />
            <h2 className="mt-4 text-3xl"><T k="chess.title" /></h2>
            <p lang="hi" className="mt-1 font-hindi text-xl font-semibold text-haldi">“घोड़ा f3 पर चलाओ”</p>
            <p className="mt-4 text-lg"><T k="chess.body" /></p>
          </article>
          <article className="border-[3px] border-black bg-genda p-8 shadow-xl">
            <Flower2 className="size-10" aria-hidden />
            <h2 className="mt-4 text-3xl"><T k="rangoli.title" /></h2>
            <p lang="hi" className="mt-1 font-hindi text-xl font-semibold text-neel">“बीच में पीला, बाहर लाल”</p>
            <p className="mt-4 text-lg"><T k="rangoli.body" /></p>
          </article>
        </section>

        <section className="border-y-[3px] border-black bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className="text-4xl"><T k="lang.title" /></h2>
            <p className="mt-3 max-w-[52ch] text-lg"><T k="lang.body" /></p>
            <ul className="mt-8 flex flex-wrap gap-3" aria-label="Supported languages">
              {LANGUAGES.map((l, i) => (
                <li
                  key={l.code}
                  className={`border-2 border-black px-4 py-2 text-xl font-semibold shadow-md ${["bg-haldi", "bg-genda", "bg-white", "bg-[#ffd9d9]", "bg-[#d4f0ee]"][i % 5]}`}
                >
                  {l.native}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-neel text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 className="max-w-[20ch] text-4xl"><T k="consent.title" /></h2>
              <p className="mt-5 max-w-[48ch] text-lg text-white/90"><T k="consent.body" /></p>
            </div>
            <div className="border-[3px] border-black bg-white p-6 text-black shadow-xl">
              <p lang="hi" className="font-hindi text-xl font-extrabold">क्या मैं यह रंगोली परिवार को भेज दूँ?</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <span className="border-[3px] border-black bg-genda px-5 py-2 font-head text-lg shadow-md"><T k="consent.yes" /></span>
                <span className="border-[3px] border-black bg-white px-5 py-2 font-head text-lg shadow-md"><T k="consent.no" /></span>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="flex items-center gap-3 text-4xl">
            <ShieldCheck className="size-9" aria-hidden /> <T k="trust.title" />
          </h2>
          <ul className="mt-8 grid gap-5 text-lg md:grid-cols-3">
            {(["trust.1", "trust.2", "trust.3"] as const).map((k, i) => (
              <li key={k} className={`border-[3px] border-black bg-white p-6 shadow-md border-l-[10px] ${["border-l-genda", "border-l-mor", "border-l-sindoor"][i]}`}>
                <T k={k} />
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t-[3px] border-black bg-genda">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between">
            <h2 className="max-w-[20ch] text-4xl"><T k="final.title" /></h2>
            <Button asChild size="xl" variant="secondary">
              <Link href="/dashboard"><T k="cta.primary" /></Link>
            </Button>
          </div>
        </section>
      </main>
      <footer className="border-t-[3px] border-black bg-white px-4 py-6 text-base">
        <div className="mx-auto max-w-6xl">Chaupal — <T k="footer" /></div>
      </footer>
    </>
  );
}

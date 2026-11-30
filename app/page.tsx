import Link from "next/link";
import { HeroBoard } from "@/components/landing/hero-board";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

const steps = [
  {
    title: "You speak",
    hindi: "आप बोलिए",
    body: "Tap the big red button and talk the way you talk to family — Hindi, English or both in one sentence.",
  },
  {
    title: "Chaupal acts",
    hindi: "चौपाल करता है",
    body: "Your companion picks the right action: a chess move, a colour for the rangoli, a message for the family group.",
  },
  {
    title: "Family sees it",
    hindi: "परिवार देखता है",
    body: "The same board updates on your grandson's phone within seconds. His reply comes home the same way.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-16">
          <div className="min-w-0">
            <p lang="hi" className="mb-4 text-2xl font-extrabold text-neel">
              शाम की चौपाल, अब हर घर में
            </p>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl">Good company is just a conversation away.</h1>
            <p className="mt-6 max-w-[34ch] text-xl">
              Meet Chaupal, your voice-first companion. Talk, play chess with family, draw a rangoli and
              keep life&apos;s small moments — simply by speaking.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Button asChild size="xl">
                <Link href="/dashboard">Meet your companion</Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="bg-white">
                <Link href="#how">See how it works</Link>
              </Button>
            </div>
          </div>
          <HeroBoard />
        </section>

        <section id="how" className="border-y-[3px] border-black bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="max-w-[18ch] text-4xl sm:text-5xl">One voice, one board, the whole family.</h2>
            <ol className="mt-12 grid gap-0 md:grid-cols-3">
              {steps.map((step, i) => (
                <li
                  key={step.title}
                  className="border-[3px] border-black p-7 md:-ml-[3px] first:md:ml-0 [&:not(:first-child)]:-mt-[3px] md:[&:not(:first-child)]:mt-0"
                >
                  <span className="flex h-14 w-14 items-center justify-center border-[3px] border-black bg-genda font-head text-2xl">
                    {i + 1}
                  </span>
                  <h3 className="mt-6 text-2xl">{step.title}</h3>
                  <p lang="hi" className="text-xl font-semibold text-mor">{step.hindi}</p>
                  <p className="mt-3 text-lg">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2">
          <article className="border-[3px] border-black bg-mor p-8 text-white shadow-xl">
            <h2 className="text-4xl">Chess across cities</h2>
            <p lang="hi" className="mt-1 text-2xl font-semibold">शतरंज, दूर रहकर भी साथ</p>
            <p className="mt-5 text-lg">
              Say “knight to f3” or “घोड़ा f3 पर”. The chess engine checks every move, so nothing illegal
              ever reaches the board. If your grandson moves first, Chaupal tells you why your move waited.
            </p>
          </article>
          <article className="border-[3px] border-black bg-white p-8 shadow-xl">
            <h2 className="text-4xl">Rangoli at the doorstep</h2>
            <p lang="hi" className="mt-1 text-2xl font-semibold text-sindoor">बीच में पीला, बाहर लाल</p>
            <p className="mt-5 text-lg">
              A generator draws the pattern; you choose the colours by speaking. Exactly the regions you name
              are filled — nothing more, nothing less.
            </p>
          </article>
        </section>

        <section className="bg-neel text-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="max-w-[20ch] text-4xl sm:text-5xl">Nothing leaves the house without your say.</h2>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <span className="border-[3px] border-black bg-genda px-6 py-3 font-head text-2xl text-black shadow-lg">
                <span lang="hi">हाँ</span> — send it
              </span>
              <span className="border-[3px] border-black bg-white px-6 py-3 font-head text-2xl text-black shadow-lg">
                <span lang="hi">मत भेजो</span> — keep it
              </span>
            </div>
            <p className="mt-8 max-w-[52ch] text-lg">
              Before a picture or message goes to the family&apos;s Telegram, Chaupal asks. It can&apos;t say yes on
              your behalf — the server refuses a confirmation that doesn&apos;t come from you.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-4xl">Built to be trusted</h2>
          <ul className="mt-8 grid gap-6 text-lg md:grid-cols-3">
            <li className="border-l-[6px] border-genda pl-5">
              Runs on a Fly.io Sprite. The agent reaches OpenAI and Gnani through Sprites Connectors, so their
              keys never sit on the machine.
            </li>
            <li className="border-l-[6px] border-mor pl-5">
              Gnani speech understands Hindi, English and Hinglish, and answers in a natural Indian voice.
            </li>
            <li className="border-l-[6px] border-sindoor pl-5">
              Sign in with Google, GitHub, Facebook or Microsoft — or email. Your games and conversations are
              visible only to you and the family you invite.
            </li>
          </ul>
        </section>

        <section className="border-t-[3px] border-black bg-genda">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 md:flex-row md:items-center md:justify-between">
            <h2 className="max-w-[20ch] text-4xl">The square is open again.</h2>
            <Button asChild size="xl" variant="secondary">
              <Link href="/dashboard">Meet your companion</Link>
            </Button>
          </div>
        </section>
      </main>
      <footer className="border-t-[3px] border-black bg-white px-5 py-6 text-base">
        <div className="mx-auto max-w-6xl">Chaupal — built for Fly.io Hacksgiving 2026.</div>
      </footer>
    </>
  );
}

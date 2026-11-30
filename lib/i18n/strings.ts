/** English source for every translatable UI string. Translations are cached per language. */
export const STRINGS = {
  "nav.home": "Home",
  "nav.play": "Play chess",
  "nav.rangoli": "Rangoli",
  "nav.family": "Family",
  "nav.account": "My account",
  "nav.menu": "Menu",
  "nav.signin": "Sign in",
  "nav.language": "Language",

  "hero.kicker": "The evening square, now in every home",
  "hero.title": "Good company is just a conversation away.",
  "hero.body":
    "Speak in your own language. Chaupal plays chess with your family, draws rangoli at your doorstep and shares the moments that matter — only when you say yes.",
  "cta.primary": "Meet your companion",
  "cta.secondary": "See how it works",
  "hero.caption": "A spoken request, played on a real board by the chess engine.",

  "how.title": "One voice, one board, the whole family.",
  "how.1.title": "You speak",
  "how.1.body": "Tap the big red button and talk the way you talk to family.",
  "how.2.title": "Chaupal acts",
  "how.2.body": "It picks the right action: a chess move, a rangoli colour, a message for the family.",
  "how.3.title": "Family sees it",
  "how.3.body": "The same board updates on your grandson's phone within seconds.",

  "chess.title": "Chess across cities",
  "chess.body":
    "Say “knight to f3”. The chess engine checks every move, so nothing illegal reaches the board. If your grandson moves first, Chaupal tells you why your move waited.",
  "rangoli.title": "Rangoli at the doorstep",
  "rangoli.body":
    "A generator draws the pattern and you choose the colours by speaking. Exactly the parts you name are filled.",

  "consent.title": "Nothing leaves the house without your say.",
  "consent.body":
    "Before a picture or message goes to the family's Telegram, Chaupal asks. It cannot say yes on your behalf.",
  "consent.yes": "Yes, send it",
  "consent.no": "No, keep it",

  "lang.title": "Speaks your language",
  "lang.body": "All 22 languages of India's Eighth Schedule, and English. Choose yours from the top of the page.",

  "trust.title": "Built to be trusted",
  "trust.1": "Runs on a Fly.io Sprite. The agent reaches its AI services through Sprites Connectors, so no keys live on the machine.",
  "trust.2": "Gnani speech understands Hindi, English and Hinglish, and answers in a natural Indian voice.",
  "trust.3": "Sign in with Google, GitHub, Facebook or Microsoft. Your games are visible only to you and the family you invite.",

  "final.title": "The square is open again.",
  "footer": "Built for Fly.io Hacksgiving 2026.",

  "dash.greeting": "Namaste",
  "dash.subtitle": "What shall we do today?",
  "dash.talk": "Talk to Chaupal",
  "dash.talk.note": "Tap the red button and speak.",
  "dash.chess": "Play chess",
  "dash.chess.note": "With family or the computer.",
  "dash.rangoli": "Draw a rangoli",
  "dash.rangoli.note": "Choose colours by voice.",
  "dash.family": "Family",
  "dash.family.note": "Connect the family Telegram.",
  "dash.recent": "Recent games",

  "voice.idle": "Tap to talk",
  "voice.listening": "Listening… tap to stop",
  "voice.thinking": "Thinking…",
  "voice.speaking": "Speaking",
} as const;

export type StringKey = keyof typeof STRINGS;

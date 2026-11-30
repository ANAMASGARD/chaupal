# Hacksgiving submission kit

## Short description

Chaupal (चौपाल) is a voice-first companion for elders. A grandmother speaks in Hindi; her agent plays her
move on a real chessboard her grandson sees on his phone, colours the rangoli she describes, and shares
it to the family Telegram only when she says "haan". It runs on a Fly.io Sprite and reaches OpenAI and
Gnani through Sprites Connectors, so no provider key ever sits on the machine.

- Live demo: https://chaupal-bujty.sprites.app
- Source: https://github.com/ANAMASGARD/chaupal (make public or add judges before submitting)
- Connectors: `openai` (agent LLM), `gnani` (speech-to-text and text-to-speech)

## Demo script (about 2 minutes)

1. Landing page: the knight takes the rook after the Hindi request.
2. Sign in on the tablet (Dadi) and on a phone (grandson), each with two-step verification.
3. Dadi taps the red button: "शतरंज खेलते हैं, मेरे पोते को बुलाओ". The agent creates a family game.
4. Tap **Send on Telegram** → consent card → **हाँ, भेजो** (or copy the invite link). Grandson opens
   `/join/...` and joins.
5. Dadi: "घोड़ा f3 पर चलाओ". The move appears on the grandson's phone within seconds. He replies.
6. Stale move: grandson moves while Dadi asks for a move from the old position; the refusal explains he
   moved first.
7. Rangoli: "बीच में पीला, बाहर लाल". Exactly those regions fill.
8. "मेरी रंगोली परिवार को दिखाओ" → Chaupal asks → "मत भेजो" keeps it; ask again → "हाँ" sends it.
9. Terminal: `sprite exec -- node /home/sprite/chaupal/scripts/connector-smoke.mjs` shows both
   connectors answering from inside the Sprite.

## Social post draft

The evening chaupal, rebuilt for families who live apart. 🪔
Dadi speaks Hindi → her agent plays the move on a real board → her grandson sees it on his phone.
Rangoli by voice. Nothing reaches the family Telegram without her "haan".
Running on a @flydotio Sprite; OpenAI and Gnani go through Sprites Connectors, so no keys live on the box.
#Hacksgiving

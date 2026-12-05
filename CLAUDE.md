# Brandlarm CAD – arbetsanteckningar

Webbapp i en enda HTML-sida för serviceritningar för brandlarm (SBF 110:8 och 110:7), anläggarintyg och serviceprotokoll (BL 401). Används på dator, iPad och telefon. Beställaren är brandlarmstekniker, inte programmerare: svara på svenska, kort, resultatet först, och säg alltid vad som är provat och inte.

## Bygga och publicera

- Källkoden ligger i `src/`: `head.html` (HTML och CSS), `app.js` (huvudlogik), `vec.js` (läser vektor-PDF), `intyg.js` (anläggarintyg, Word), `extra.js` (egna symboler, granskning, provläge, backup, bildskanning).
- `python3 build.py` sätter ihop allt med `symbols.json` och `demo.json` till `index.html` i roten. Redigera aldrig `index.html` för hand.
- Webbsidan är GitHub Pages från grenen `gh-pages`: https://karlsvenniklas-dot.github.io/CAD/ (stort CAD). Pusha alltid både `main` och `main:gh-pages`.
- Samma `index.html` finns också publicerad som en artefakt i Claude. Den uppdateras inte härifrån. Där fungerar AI-tolkning och molnsynk, på webbsidan gör de inte det.

## Principer

- Mallen är facit. Symboler, streckfont (`SF`, ritas med `ST`), namnruta, symboltabell, sektionsförteckning och adressrutor ska se ut som i beställarens riktiga serviceritning. Ändra inte utskriftens utseende utan att han bett om det.
- Inlästa ritningar är heliga: symboler ska ligga exakt där de låg i originalet, osäkra tolkningar flaggas (`d.q=1`) och visas under "Granska inläsningen". Hitta aldrig på adresser.
- Ritläge och Serviceläge hålls isär (`#wm`, `setWm`).
- Allt ska gå med finger: inget som kräver hover eller högerklick.
- Regelvärden ska komma från SBF-texten eller från beställaren, inte ur minnet.
- Sparade projekt får inte gå sönder. Nya fält per blad ska in i `PLAN_KEYS`.

## Hur koden hänger ihop

- Canvas 2D, världsenhet meter. Projektet är `P`; blad växlas med `activate` och `PLAN_KEYS`.
- Verktyg: select, multi (Flera), clip (Klipp), place, area, cable, chain (Kabelväg), text, road, measure, samt erase/crop/cloud under Projekt.
- PDF-inläsning (`setOpen` i `app.js`): först letas symbolförklaringen upp på alla sidor (`vecLearn`), sedan läses varje blad med `vecRead` → `vecAnalyze` (symboler, adressrutor, hänvisningslinjer) → `vecPlan` (sektionsytor, skala, beskärning, underlag via `vecUnderlay`).
- `window.__bl` är en testkrok med interna funktioner.

## Tester

`sh tests/run.sh` kör Playwright-testerna mot en lokal server på port 8766. De skriver ut värden att läsa av, de är inte pass/fail. Titta efter `PAGEERR` och jämför med siffrorna nedan.

- `tests/mkpdf.py` gör en påhittad ritning (`/tmp/los.pdf`) med detektorer med svart kontur och lösa nummer. `cadtest48` läser in den: 2 sektionsytor, 5 symboler, alla med adress.
- Testerna 30, 34, 44, 46 och 47 behöver en riktig serviceritning som PDF i `tests/private/`, och 34 dessutom ett anläggarintyg som .docx. Mappen ligger i `.gitignore` eftersom filerna är kundmaterial. Be beställaren om filerna. Lägg aldrig kundritningar i repot, det är publikt.
- Referensvärden för beställarens provritning: 3 ritblad, 13 sektionsytor, 145 symboler, 116 med avläst adress, 7 utan, 34 flaggade. Mot intyget: rök 44 och värme 23 stämmer per sektion; larmknappar 11 mot 12; larmdon akustiska 12, optiska 6 mot 4, kombinerade 19 mot 21.
- Vissa äldre tester klickar i Projekt-fliken, där avsnitten numera är hopfällda. Klicka på rubriken först om ett sådant test hänger.

## Känt och kvar att göra

- Inget är provat på riktig telefon eller iPad, bara i motsvarande bredder i Chrome. Mörkt läge är inte kontrollerat efter utseendebytet.
- Inläsningen är bara provad på en riktig ritning och en påhittad. Kabelinläsning är oprovad på riktig ritning.
- Lösa nummer intill symboler läses som adress på slinga 1 (`P.adrFmt='n'` skriver bara numret). Tolkningen är inte bekräftad av beställaren.
- Långa sneda streck från sektionsnummer syntes på en av hans ritningar. Orsaken är inte utredd, PDF:en saknas.
- Adressenheter i en styrningslista bredvid planen räknas som enheter och kan bli dubbletter mot samma adress inne på planen.
- Bildskanningen av rena bild-PDF:er (`scanRun`) är opålitlig.
- Word-ifyllnaden fyller bara sektionsförteckningen. Utdata är öppnade i LibreOffice, inte MS Word.
- Urklipp (Klipp) följer med i PDF men inte i DXF.
- Obesvarade frågor: hur konventionella enheter märks (3/2 eller annat), vad detektorsymbolen med två streck överst betyder, och om demoritningen ska ligga kvar i det publika repot.

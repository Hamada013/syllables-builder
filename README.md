# مقطع · قطار الأصوات

A phonological awareness app for children (spoken Syrian voice). Words of a sentence, syllables and sounds are the wagons of a
train; the first one is behind the engine, on the right. Until 2026-12-27 the app had two syllable tests; that version is in the
git history, and its saved goals and answers still count.

- **Eight stations**, from big pieces of speech to small ones: words of a sentence, syllables, rhyme, first sound, last sound,
  blending, segmenting, changing a sound. Each has three parts, easier to harder; five have a fourth part where the child says the
  answer and the therapist marks it. Order and sources: `assets/intervention-goals.js`.
- **Data**: `assets/data.js` (words, questions, letters), pictures `assets/img/<id>.webp`, voices `assets/snd/`. A letter is spoken as
  a sound, never by its name.
- **A round** (`assets/app.js`): the app plays one question by itself, then the child's questions (level: easy 4 questions and 2
  pictures, moderate 5 and 3, advanced 6 and 3), then the missed ones once more without marks. Age is never used.
- **A record**: `{ k: question, s: station, p: part, ok: 1 | 0 | null, n: pictures to choose from (0 = builds or says it) }`, first
  answer only. `null` = said at home, where nobody marks. Sessions are in `child.taffaha.sessions` (`assets/store.js`, key
  `syllables-builder-v1`); `attempts` are the answers of the old version.
- **The railway**: `assets/road.js` turns the plan into today's station. A star at 80%; after three days without a star the next goal
  has its turn, and the missed one comes back later.
- **Test** (therapist): one station with 9 questions, or all stations with 24, on purpose only. No help and no right or wrong.
- **Report**: `assets/report.js` and `assets/charts.js` draw the same graphs on the screen and in the PDF.
- **At home** (private link): no lock, test, report, plan, accounts or percentages, and only the stations of the plan.
  `tests/browser.cjs` checks it.
- **Clinic**: app id `taffaha` in `assets/speech-sync.js`, the clinic board, the parents' board, the reports page and the launcher.
- `assets/suite-footer.*` is shared with other apps and not used here.
- After any change: `npm run build` (offline list), `npm test`, and `npm run test:browser` (Chromium and WebKit, clinic with a
  stand-in database, offline copy). Pushing `main` publishes the app through GitHub Actions.

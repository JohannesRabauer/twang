# Twang

Stretch a rubber band around pins with none caught inside, then snap it. Every band becomes a beat: a triangle plays 3 times per bar, a pentagon 5 times, an octagon 8 times. Collect enough different shapes and your song breaks into its chorus, where every band is multiplied.

Play: https://johannesrabauer.github.io/twang/ (German and English, phone and desktop, sound optional)

## How to play

- **Band.** Pick three or more pins. Every picked pin must be a corner, and no other pin may be inside. More corners pay far more: 10, 40, 120, 400, 1,200, 3,600, 9,000.
- **Song.** Each kind of band has one slot. Filled shapes spin and beat, dashed ones are missing from your song.
- **Chorus.** 3 different shapes start the first chorus, 4 the next two, then 5. While it runs (9 seconds in Rush, 4 bands in Calm and Daily) every band counts as often as your song has shapes. Then a new verse starts from silence. Every chorus counts one more than the last, up to 6 more.
- **Moments.** The tape around the board is one bar. Numbered dots show where shapes beat together. Snap while the runner passes a dot and the band counts that many times. Alone, each hit also raises the next chorus by one, up to three.
- **White pins** double the band they are part of. **Star pins** are jokers: their band also adds the smallest shape you are missing. Dotted rings show where the next pins land.

| Mode | |
| --- | --- |
| Rush | Pins keep falling, faster and faster, with a drum roll of 4 to 7 pins every 24 seconds or so. A band on a moment holds them back briefly. 30 pins start a countdown; snap a band in time or the run ends. |
| Calm | No clock. Pins land after each snap. More than 30 end the run. |
| Daily | The same board for everyone, 20 snaps. |
| Duel | Two players on one device, 8 turns each of 15 seconds, in the order A, BB, AA, BB … A. Your own shapes multiply your bands. A band snapped on a moment also silences the same shape in the rival's song. Each player's last two turns count double. |

**Goals and bands.** Three goals are open at a time, 24 in all. Finishing them unlocks bands for Rush and Calm: *Soft* (3 goals) may trap one pin but has a shorter chorus, *Pearl* (7) brings twice the white pins but dots do not count, *Beat* (12) counts one more on every dot but needs an extra shape for each chorus.

**Controls.** Touch or mouse: tap pins or drag across them, tap the middle of the band (or the button) to snap, right-click to clear. Keyboard: arrows or WASD move, Space or Q picks, Enter or E snaps, Esc clears.

## Run and test

No build step and no dependencies. Node 22 or newer is needed only for the server and the tests.

```
npm start      # http://localhost:4171/twang/
npm test       # rules, translations, balance
npm run bots   # how bots of different skill do in each mode
```

- `public/` is the published game. `js/rules.js` holds all rules without DOM access, `js/strings.js` both languages.
- `js/goals.js` holds the goals and what they unlock. `PLAYTEST.md` records what playing it showed.
- `tools/bots.js` holds the bots used for tuning, `tests/` checks the bounds.
- A push to `main` runs the tests and publishes `public/` to GitHub Pages.

---

# Twang (Deutsch)

Spann ein Gummiband um Nadeln, ohne eine einzufangen, und lass es schnalzen. Jedes Band wird zum Beat: Ein Dreieck schlägt 3-mal pro Takt, ein Fünfeck 5-mal, ein Achteck 8-mal. Sammle genug verschiedene Formen, dann beginnt der Refrain, und jedes Band zählt mehrfach.

- **Band.** Wähl drei oder mehr Nadeln. Jede muss eine Ecke sein, und keine andere darf innen liegen. Mehr Ecken bringen viel mehr Punkte.
- **Song.** Jede Form hat ein Feld. Gefüllte Formen drehen sich und spielen, gestrichelte fehlen dir noch.
- **Refrain.** Er beginnt nach 3, dann 4, später 5 verschiedenen Formen. Solange er läuft (9 Sekunden in Tempo, 4 Bänder in Ruhe und Täglich), zählt jedes Band so oft, wie dein Song Formen hat. Danach beginnt eine neue Strophe, und jeder Refrain zählt eins mehr als der vorige.
- **Gemeinsame Schläge.** Das Maßband um das Brett ist ein Takt. Punkte mit Zahl zeigen, wo sich Schläge treffen. Schnalz, wenn der Läufer dort ankommt. Allein zählt dafür auch der nächste Refrain eins mehr.
- **Weiße Nadeln** verdoppeln ihr Band. **Sterne** sind Joker und bringen zusätzlich eine Form, die dir fehlt.
- **Ziele.** Drei sind immer offen. Sie schalten Bänder frei, mit denen du anders spielst: Weich, Perle und Beat.
- **Tempo:** Nadeln fallen immer schneller, ein Band auf einem gemeinsamen Schlag hält sie kurz auf. **Ruhe:** ohne Uhr. **Täglich:** für alle dasselbe Brett, 20 Bänder. **Duell:** zu zweit an einem Gerät, je 8 Züge, die letzten zwei zählen doppelt. Auf einem gemeinsamen Schlag verstummt dieselbe Form im Song deines Gegenübers.

**Steuerung.** Tippen oder ziehen, in die Mitte des Bands tippen zum Schnalzen, Rechtsklick löst. Tastatur: Pfeile oder WASD bewegen, Leertaste oder Q wählt, Enter oder E schnalzt, Esc löst.

**Starten und testen.** `npm start` öffnet den Server auf http://localhost:4171/twang/, `npm test` prüft Regeln, Übersetzungen und Balance.

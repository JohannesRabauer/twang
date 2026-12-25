# Twang

Stretch a rubber band around pins with none caught inside, then snap it. Every band becomes a beat: a triangle plays 3 times per bar, a pentagon 5 times, an octagon 8 times. Collect enough different shapes and your song breaks into its chorus, where every band is multiplied.

Play: https://johannesrabauer.github.io/twang/ (German and English, phone and desktop, sound optional)

![A chorus in Twang: the collected shapes spin behind a stretched rubber band](docs/screenshots/play.webp)

<p align="center">
  <img src="docs/screenshots/menu.webp" height="200" alt="Start screen">
  <img src="docs/screenshots/two-players.webp" height="200" alt="Two players on one device">
  <img src="docs/screenshots/phone.webp" height="200" alt="On a phone, in German">
</p>

## How to play

- **Band.** Pick three or more pins. Every picked pin must be a corner, and no other pin may be inside. More corners pay far more: 10, 40, 120, 400, 1,200, 3,600, 9,000.
- **Song.** Each kind of band has one slot. Filled shapes spin and beat, dashed ones are missing from your song.
- **Chorus.** 3 different shapes start the first chorus, 4 the next two, then 5. While it runs (9 seconds against the clock, 4 bands without) every band counts as often as your song has shapes. Then a new verse starts from silence. Every chorus counts one more than the last, up to 6 more.
- **In time.** A drum plays four steady beats per bar, and a ring closes onto the band. Snap as it touches: the band counts ×2, and ×3 as long as you stay in time. Off the beat you get the normal points, never less. Against the clock a band on the beat also holds the pins back for a moment.
- **Numbers on the tape.** The tape around the board is one bar. Numbers show where your shapes play together. Snap while the runner is there and the band counts that many times as well.
- **White pins** double the band they are part of. **Star pins** are wild cards: their band also adds the smallest shape you are missing. Dotted rings show where the next pins land.
- **Extras.** Once you have reached a chorus, every later one ends with a choice of two extras for the rest of the run, for example *Earworm* (every verse starts with a triangle) or *Small but mighty* (triangles and squares count triple).

| Mode | |
| --- | --- |
| Play | Pins keep falling, faster and faster, with a drum roll of 4 to 7 pins every 24 seconds or so. 30 pins start a countdown; snap a band in time or the run ends. |
| Two players | On one device, 8 turns each of 15 seconds, in the order 1, 2 2, 1 1, 2 2 … 1. Your own shapes multiply your bands. A band snapped on a number also silences the same shape in the rival's song. Each player's last two turns count double. |
| Daily run | The same board and the same extras for everyone, 20 snaps. |
| No clock | Pins land after each snap. More than 30 end the run. |

**Goals and bands.** Three goals are open at a time, 36 in all. Finishing them unlocks bands, each with its own best score: *Soft* (3 goals) may trap one pin but has a shorter chorus, *Pearl* (7) brings twice the white pins but the numbers do not count, *Drum* (12) counts one more on every number but needs an extra shape for each chorus. After 5, 10 and 15 goals a new extra joins the choice between verses.

**Controls.** Touch or mouse: tap pins or drag across them, tap the middle of the band (or the button) to snap, right-click to clear. Keyboard: arrows or WASD move, Space or Q picks, Enter or E snaps, Esc lets go, P pauses.

## Run and test

No build step and no dependencies. Node 22 or newer is needed only for the server and the tests.

```
npm start      # http://localhost:4171/twang/
npm test       # rules, translations, balance
npm run bots   # how bots of different skill do in each mode
```

- `public/` is the published game. `js/rules.js` holds all rules without DOM access, `js/strings.js` both languages.
- `series.css` and `js/series.js` are the frame shared by all ten games (see `STYLE.md`) and stay unchanged here; `style.css` holds what belongs to Twang.
- `js/goals.js` holds the goals and what they unlock. `PLAYTEST.md` records what playing it showed.
- `tools/bots.js` holds the bots used for tuning, `tests/` checks the bounds.
- A push to `main` runs the tests and publishes `public/` to GitHub Pages.

---

# Twang (Deutsch)

Spann ein Gummiband um Nadeln, ohne eine einzufangen, und lass es schnalzen. Jedes Band spielt danach mit: Ein Dreieck schlägt 3-mal pro Takt, ein Fünfeck 5-mal, ein Achteck 8-mal. Sammle genug verschiedene Formen, dann beginnt der Refrain, und jedes Band zählt mehrfach.

- **Band.** Wähl drei oder mehr Nadeln. Jede muss eine Ecke sein, und keine andere darf innen liegen. Mehr Ecken bringen viel mehr Punkte.
- **Lied.** Jede Form hat ein Feld. Gefüllte Formen drehen sich und spielen, gestrichelte fehlen dir noch.
- **Refrain.** Er beginnt nach 3, dann 4, später 5 verschiedenen Formen. Solange er läuft (9 Sekunden gegen die Zeit, sonst 4 Bänder), zählt jedes Band so oft, wie dein Lied Formen hat. Danach beginnt eine neue Strophe, und jeder Refrain zählt eins mehr als der vorige.
- **Im Takt.** Die Trommel schlägt viermal pro Takt, und ein Ring zieht sich um das Band zusammen. Schnalz, wenn er es berührt: Das Band zählt ×2, und ×3, solange du im Takt bleibst. Daneben gibt es die normalen Punkte, nie weniger.
- **Zahlen am Rand** zeigen, wo deine Formen zusammen spielen. Schnalz, wenn der Läufer dort ankommt, dann zählt das Band auch noch so oft.
- **Weiße Nadeln** verdoppeln ihr Band. **Sterne** sind Joker und bringen zusätzlich eine Form, die dir fehlt.
- **Extras.** Hast du den Refrain einmal erreicht, suchst du dir danach nach jedem Refrain eins von zwei Extras aus. Es bleibt bis zum Ende der Runde.
- **Ziele.** Drei sind immer offen, 36 gibt es. Sie schalten Bänder frei, die sich anders spielen und einen eigenen Rekord haben: Weich, Perle und Trommel.
- **Spielen:** Nadeln fallen immer schneller. **Zu zweit:** an einem Gerät, je 8 Züge, die letzten zwei zählen doppelt; auf einer Zahl verstummt dieselbe Form beim anderen. **Tagesrunde:** für alle dasselbe Brett, 20 Bänder. **Ohne Zeitdruck:** Nadeln landen erst nach jedem Band.

**Steuerung.** Tippen oder ziehen, ins Band tippen zum Schnalzen, Rechtsklick lässt los. Tastatur: Pfeile oder WASD bewegen, Leertaste oder Q wählt, Enter oder E schnalzt, Esc lässt los, P macht Pause.

**Starten und testen.** `npm start` öffnet den Server auf http://localhost:4171/twang/, `npm test` prüft Regeln, Übersetzungen und Balance.

## Licence / Lizenz

[MIT](LICENSE) © 2026 Johannes Rabauer

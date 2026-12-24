# Twang: brief

Stretch a rubber band around pins so that no pin is caught inside, then snap it. The pins vanish and new ones land. 30 pins fill the board and end the run. More corners pay far more.

A working single-player prototype is in `prototype/index.html`. Reuse its tested rules (`hull`, `check`, `bestBand`, spawning, scoring) and what it already learned: the band is drawn through the pin centres so inside and outside are unambiguous, landing spots are shown in advance, and the best missed band is revealed at the end. Keep Rush, Calm and Daily. Remove `prototype/` once everything useful has moved over.

## The twist: every band becomes music

A snapped band does not just vanish. It turns into a loop that keeps playing: a triangle beats 3 times per bar, a pentagon 5 times, an octagon 8 times. The loops spin as small polygons around the board, so the run composes its own polyrhythm.
- The rhythm has to matter for play: when the beats of several loops coincide, there is a short "together" moment, clearly visible as well as audible. Snapping in that moment multiplies the band.
- Many different corner counts make a richer song and more such moments, so the player weighs "biggest band now" against "the shape my song is missing".
- Limit the number of loops (oldest fades out), keep everything in one scale so it always sounds good, and make it fully playable with sound off.
- At the end the player can hear their song again next to the missed band.

## Two players

A duel on one shared board, taking turns with a short clock. Each player has a colour and an instrument. You choose what you take and what you leave for the rival. Consider letting a player's loops pay only that player.

## Main risk

The music must not distract from finding shapes, and the timing bonus must reward planning rather than mashing.

## Requirements for every game in this series

**Languages.** German and English, complete: every menu, hint, result, button, aria-label, page title and copied result text. Pick the language from `navigator.language` (German for `de*`, otherwise English), with a visible DE/EN switch that is remembered. Keep all strings in one file with the same keys for both languages, and test that the keys match. German uses informal "du", real umlauts and natural phrasing, not word-for-word translation. German text is longer: check it fits on a phone.

**Devices.** Equally good on phone and desktop. Touch, mouse and keyboard all work. Test 360x640 and 390x844 portrait, 844x390 landscape and 1440x900. No sideways scrolling, no page scroll or zoom while playing, touch targets at least 44 px, respect safe areas.

**Two players.** On one shared device, no server and no accounts. It must work both with two people touching one phone or tablet and with one keyboard on desktop. Single player stays the main mode.

**Feel.** Rules clear within 10 seconds of playing, taught inside the first run rather than by a wall of text. Instant restart. When you lose, it is clear why. Hard to master: skill must beat luck. Best scores kept in localStorage, and the game still runs when storage is blocked.

**Tech.** Plain HTML, CSS and JavaScript modules, no build step and no runtime dependencies, no requests to other servers (no web fonts, no CDN, no tracking). Graphics drawn in code, sound synthesised with WebAudio, with a mute button. Rules live in their own module without DOM access, use a seeded random generator and a fixed time step, so play is identical at 60 and 144 Hz. Runs from any static server, including from a subfolder.

**Look.** Its own distinct art direction that fits this game. Not a generic neon-on-black look, and not a copy of the sister games.

**Accessibility.** Respect `prefers-reduced-motion`, no harsh flashing, never rely on colour alone.

**Tests.** `node --test` for the rules and the translations. Also write simple bots of different skill, and use them to tune: a beginner's run lasts about 30 to 90 seconds, a stronger bot clearly outscores a weaker one, and no bot survives forever with a dull safe strategy. Keep each simulation under about a minute.

## Publishing

The user asked for each game to be published on GitHub Pages by GitHub Actions. Pages is already enabled for this repository, and `.github/workflows/pages.yml` is in place: on a push to `main` it runs `npm test`, and only if that passes it publishes the folder `public/`.
- Everything the browser needs lives in `public/`, with `public/index.html` as the start page. Nothing else gets published, and the site is open to anyone with the link, so keep notes, bots and tests outside it.
- Tests live in `tests/`, and `package.json` has a `test` script running `node --test`.
- The game is served from the subfolder `/twang/`, so all paths are relative.
- The first push that contains `public/` starts the pipeline, so push only once the game is playable.
- Address: https://johannesrabauer.github.io/twang/

## Done means

- Playable start to finish in one-player and two-player mode, in both languages, checked in a real browser at the sizes above with no console errors
- Tests pass
- `README.md` in English with a German section: what it is, how to play, controls, how to run and test it
- The pipeline has run green and the published page loads and plays
- Committed in sensible steps and pushed to `main` of this repository

Not included unless the user asks: making the repository public (it stays private), a licence, accounts, online play, ads.

Local test server: use port 4171, since sister games are built at the same time on this computer.

# Playtest, 24 December 2026

Played in a real browser in every mode, at 360x640, 390x844, 844x390 and 1440x900, in German and English, in the light and dark theme. A few bands were played by hand with real clicks. Full runs were played by a script that sends tap and key events to the page at human speed, as a newcomer (sees four corners, about 4 seconds per band) and as a record chaser (sees seven). Bots in Node checked the balance.

## Found and changed

| Found | Changed |
| --- | --- |
| Someone who just takes the biggest band hit **no** "together" moment in a whole Rush run. The twist was invisible to them. | **Chorus:** 3, 4, then 5 different shapes start it, and then every band counts as often as the song has shapes. Every bot, even the beginner, now gets there. |
| A run had no peaks. The best band was about a tenth of the score, early or late. | Verse and chorus alternate, and each chorus counts one more than the last. In Rush a shower of pins fills the board as it starts. |
| Rush pressure only rose evenly. | **Drum rolls:** 4 to 7 pins are announced, then land at once. The last one is a **joker**, which adds a missing shape. |
| Nothing but a number to return for. | **24 goals**, three at a time, that teach the game. They unlock three **bands that change play**: Soft, Pearl, Beat. |
| Dots were just waiting. | Each hit also raises the next chorus, so timing is an investment and never a must. |
| The duel's last turn was worth as much as its first. | **Finale:** each player's last two turns count double. |
| Good players emptied the board and waited, in Rush after a chorus and in Calm most of the time. | Thin boards refill quickly, and more pins are announced in Calm and Daily. |
| A newcomer who only saw four-corner bands was stuck at 1 of 3 with no idea why. | The hint names a missing shape and its slot lights up. Dots are explained only after the first chorus. |
| "Song ×1", fading shapes and the "a bigger band was there" remark: too many rules at once. | The label counts towards the chorus. Shapes no longer fade. The remark is gone. |
| Big bands left without weight. | An 80 ms freeze before they go, stronger shake, drums and large spinning shapes in the chorus. |
| The end screen did not show what was close. | It names the missed band and its points, says when one shape was missing for the chorus, and shows goal progress. |
| Also: small phones hid what each mode does, big scores ran into the chorus label, song icons kept spinning with reduced motion. | Fixed. |

## How it plays now

- Newcomer, Rush: 82 seconds, three close calls, the first chorus at 64 seconds.
- Mid-level, Rush: 129 seconds, four choruses, something new about every 10 to 20 seconds.
- Record chaser, Rush: chorus every 12 to 15 seconds, from ×3 up to ×12.
- Daily, all 20 snaps: three choruses. The puzzle is which big bands to save for them.

## Still weak

- **No person has played it.** Whether it is fun, and how it sounds, needs real ears and hands.
- Copying the result builds the right text, but the test browser refused access to the real clipboard.
- Not tried on a real phone: touch feel, vibration, iPhone Safari, sound delay on Bluetooth.
- Waiting for a dot is worth only a few percent in Rush. That is on purpose, but it means the rhythm matters most in Calm and Daily.
- Scores run higher than before, so old bests in Rush and Calm are easier to beat.
- The *Beat* and *Pearl* bands score somewhat higher than Classic in some modes, and all bands share one best score.
- In a duel between equal players, going second may be a small advantage. Rematches swap who starts.

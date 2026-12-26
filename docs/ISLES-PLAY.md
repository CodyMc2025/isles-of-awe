# Isles of Awe

[Play locally](../classic.html) · [Future ideas](ISLES-IDEAS.md)

Honeybank and Pinewatch share a sky. You get one divine act each year. Choose a power and tap a continent in either order. You can change your mind by tapping a selected power again. Choose **Next year** after reading the reactions. Tap the event beside it for everything that happened.

Tap the **year** to see the world, its heroes, army strengths and the state of the crossing. The **magnifier** cycles through Honeybank, Pinewatch and the full map. The **book** has the guide, event history and reset control.

Follow the road from the quay to the striped canopy in the fishing village. This village grows alongside the main settlement and shares its prayer. Rain raises crops in the two outlying fields and the original farm together. Use the full map to see ships, the kraken and the Skybridge.

The tribes name you after twelve years. **Keep ruling** starts another twelve with their history intact. The browser saves your decisions locally when storage is available. Changing browsers, clearing site data or moving a local HTML file may start a separate world.

## Four ways to play

| Powers | Try this | Watch for |
|---|---|---|
| Miracles | Answer a farmer’s prayer with Rain. | A tradition forms. Repeat its founding miracle to strengthen love or fear. |
| Wrath | Start a cult, unleash a plague or smite a wolf. | People can fear you. When fear exceeds love, altars turn red and the cult takes over worship. |
| Chaos | Send vampires to one coast and raise zombies on the other. | Vampires recruit on every third year. Zombies spread until a hero, a bonded dragon or Flame stops them. |
| Legends | Bless a champion, start a war or unite both realms. | The hero gains levels, fights automatically and can return in another body. Two prophets can bring the tribes together. |

## Build a temple on each shore

Try this eight-year sequence from a fresh world. Watch the construction frames and open the year panel to see the exact work remaining.

| Year | Cast | Watch for |
| --- | --- | --- |
| 1 | Rain on Honeybank | An altar rises. Rain adds three crops to this harvest and the next. |
| 2 | Heal on Pinewatch | The sick recover and the ward lasts through year four. |
| 3 | Followers on Honeybank | Two pilgrims arrive and up to four locals join. Church construction begins. |
| 4 | Cult on Pinewatch | Fear takes over. Across the water, Honeybank finishes its church. |
| 5 | Cult on Pinewatch | The cult hall opens. It recruits one person each year. |
| 6 | Followers on Honeybank | The church treats one sick villager. Temple builders get to work. |
| 7 | Sanctify on Honeybank | Two locals can convert. Extra work completes the temple. |
| 8 | Plague on Pinewatch | Six fall ill. The dark temple opens and the army gains four strength. |

Red crosses mark illness. Heal cures everyone and wards off the next two years of illness. Bloom also answers a plea for medicine. Every four sick villagers reduce food production by one. If you cast Heal before the fever prayer, a protected village will ask for something else.

| Congregation | Love at least equals fear | Fear exceeds love | Work to finish |
| --- | --- | --- | --- |
| 2 | Altar adds one faith per year | Blood Altar adds one faith per year | 1 |
| 6 | Church treats one case a year | Cult Hall recruits one villager a year | 4 |
| 12 | Temple gives two food a year | Dark Temple adds four army strength | 8 |

Completed sites keep working as higher tiers open. A change of heart converts the whole complex and preserves work. Healthy workers contribute one work plus another for every six workers. Sanctify adds up to five work on an eligible site. Cast it at a completed temple for a feast worth five food and three faith. A prophet recruits one follower a year.

## One route through the first ten years

1. Bless a hero in Honeybank. Mira will guard the coast.
2. Summon a dragon there. With a living champion, the dragon accepts a rider.
3. Give Pinewatch vampires. Check the chronicle for Mira’s first guild expedition.
4. Raise zombies on Pinewatch. A kraken also wakes around this time. Check what happens when it meets a dragon rider.
5. Welcome orcs to Honeybank. Its smiths help build a bridge, and the tribe’s newest lineage can shape Mira’s next body.
6. Send Flame to Pinewatch to burn out the horde. Look for a phoenix beside the fallen champion’s name.
7. Choose Rebirth in Honeybank. Check the world book for Mira’s new life and the relic she kept.
8. Declare War from Honeybank. Ships can carry armies while the strait is clear.
9. Bless a prophet in Pinewatch.
10. Bless a prophet in Honeybank. With both prophets active, the tribes unite. Orc smiths let them finish the Skybridge as soon as both shores have hamlets.

Try changing year two. A dragon without a rider eats grain. A blockade can buy a weaker tribe time to recover, but both sides lose fish.

## Controls and offline build

| Key | Action |
|---|---|
| Q, W, E, R | Miracles, Wrath, Chaos, Legends |
| 1–5 | Choose a power in the active group |
| Left or right arrow | Choose a continent |
| Enter | Advance after acting |
| Z, H, Escape | Change view, open guide, cancel selection or close book |

Run `python3 tools/package_isles.py` in the project root to create `dist/Isles of Awe.html`. It includes the game, Three.js, Barlow, the portrait and miracle sheets and their notices. No server or sign-in is needed.

Run `node tests/isles-story.cjs`, `node tests/isles-saga.cjs` and `node tests/isles-worship.cjs` to check the simulation. With Playwright and Chromium available, run `node tests/isles-browser.cjs` and `node tests/isles-browser.cjs "dist/Isles of Awe.html"` to check source and bundle. Set `CHROMIUM_PATH` if Chromium is outside Playwright’s default location.

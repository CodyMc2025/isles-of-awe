# Isles of Awe

[Play from the source](classic.html) · [Guide](docs/ISLES-PLAY.md) · [Story](docs/ISLES-STORY.md) · [Roadmap](docs/ISLES-ROADMAP.md) · [Milestone](https://github.com/CodyMc2025/isles-of-awe/milestone/1)

This is a self-contained, playable prototype. The first code revision is `44db352`. Gameplay and rendering live in `src/isles`, browser and simulation checks in `tests`, story proposals and visual targets in `docs`. Generate a portable game with `python3 tools/package_isles.py`. Only four assets are imported. Their hashes, sources and notices are in [credits](assets/credits.csv).

## GitHub Pages

[Play online](https://codymc2025.github.io/isles-of-awe/classic.html) · [Field guide](https://codymc2025.github.io/isles-of-awe/guide.html) · [Screenshot](https://codymc2025.github.io/isles-of-awe/preview.png)

The public repository serves `index.html` (opens The Hand), `classic.html` (this card game), `guide.html` and `preview.png` from the root of `main`. The scripts and CSS stay in `src/isles`. The CSS resolves the original images and font relative to its own directory. Check paths with `python3 tests/isles-pages.py`. Pass the Pages URL as the first argument to compare the deployed files with the local checkout.

The [earlier Sites demo](https://isles-of-awe.newwayalberta.chatgpt.site) remains on hosting revision `aeef176` with gameplay from `44db352`. The two websites have separate browser storage. Publishing to GitHub Pages leaves the Sites demo unchanged.

## Chaos update · Goal 1 · Bigger world

The terrain at `80abf82` measures about 1.51 times the original land area on each shore. Both shores have a riverside fishing village, two additional crop fields, denser woodland, stepped cliffs and a waterfall. Each shore still shares one population, food supply, prayer and worship path. The strait is wider. Its bridge and boat routes follow the new beaches in portrait and landscape.

Tap the magnifier to inspect Honeybank, Pinewatch and then both shores. Find the striped fish stall below each waterfall. The nearby huts change into tiled cottages when the shore reaches Village. Try Rain to see all three crop plots grow. Existing worlds use the new terrain without restarting.

The 20 powers, simulation, input and save code are unchanged from `004961c`. The five Node suites passed, including new coastline, dock, bridge and frame pacing checks. Replaying 100 previous saves matched the state and decision outcomes over 4,800 turns.

The renderer targets 60 frames per second, skips animation on hidden shores and simplifies forests at a distance. Sustained slow frames reduce resolution, fine scenery and wave detail. The 390 × 844 Chromium overview went from 76,297 to about 33,600 triangles per steady frame. Inspection used 42 draw calls compared with 77–78 for both shores. These counts measure rendering work. Mid-range phone frame rates still need a hardware test.

Chromium passed a full chronicle, both paths of worship, a blockade, reload and reset using desktop controls (1440 × 850) and emulated touch in both orientations (390 × 844 and 844 × 390). The source and portable HTML both passed the WebGL detail test. The offline build has SHA-256 `3f860f41ce37db4c189aa724213197308559357fccdbcd7ad799dcde2bc2e8cf`.

## Previous release · Twenty powers

The [catalog](src/isles/powers.js) defines five powers in each of four groups. Each uses one annual prayer. It supplies targets, direct and ongoing effects, conditions, unlocks and combinations to the game and its book. Try **Legends → Bless hero** on Honeybank, advance the year and choose **Chaos → Dragon** on the same shore. The hero bonds with the dragon. Cast Dragon first in a separate game to see it raid the grain store.

The gameplay revision `79199ba` preserves the original power IDs and hotkey order. The four Node checks cover all 20 powers, love and fear, existing title thresholds, worship, heroes and crossings. Replaying 100 saves from `478a24e` matched the simulation state and decision results over 4,800 turns. The title system and the separate field guide rewrite remain outside this change.

The Pages layout at `dfd3d0f` passed the logic checks and a clean staging test under `/isles-of-awe/`. The root page and all 17 game files matched the checkout. The root game passed a 12-year playthrough, reload, continuation, reset and both temple paths in Chromium at 1440 × 850 with keyboard and mouse and at 390 × 844 and 844 × 390 with emulated touch. The portable HTML passed a separate offline Bless hero and Dragon check. Physical phone testing is still open. The single-file build has SHA-256 `bff1349565badd724fcfc554715e1bdbee8aee0096cb9c87c29ef404766377f6`.

## Confirmed direction

One divine act each year affects both shores. Twenty powers cover miracles, wrath, chaos and legends. Each shore tracks population, food, fear, love, faith, illness, converts and construction. Both traditions have three visible sites. A change in worship preserves construction. The next milestone explores how a first miracle passes from one family to another across the strait.

## Checked on the first code revision

- The story, saga and worship checks passed. They cover choices, save replay, hero rebirth, migration, the sea route, both paths of worship, and 40 simulated reigns of 120 years.
- The standalone game passed the offline Chromium browser suite with keyboard and mouse at 1440 × 850 and emulated touch at 390 × 844 and 844 × 390. Physical phones still need testing.
- The [preview script](tests/isles-preview.cjs) checks the source at both camera distances and both phone orientations. Run `node tests/isles-preview.cjs` to capture new screenshots inside `dist`. It uses an isolated profile.
- The portable game's SHA-256 is `98509bbd58bd866ffc047bf969f9233e21f25775d5706dfcc1aac8b3b1e8283d`.

**Next open question** · Is the bigger world approved for the next goal, free god hand actions between prayers?

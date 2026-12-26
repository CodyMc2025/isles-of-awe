# Isles of Awe

[Play from the source](index.html) · [Guide](docs/ISLES-PLAY.md) · [Story](docs/ISLES-STORY.md) · [Roadmap](docs/ISLES-ROADMAP.md) · [Milestone](https://github.com/CodyMc2025/isles-of-awe/milestone/1)

This is a self-contained, playable prototype. The first code revision is `44db352`. Gameplay and rendering live in `src/isles`, browser and simulation checks in `tests`, story proposals and visual targets in `docs`. Generate a portable game with `python3 tools/package_isles.py`. Only four assets are imported. Their hashes, sources and notices are in [credits](assets/credits.csv).

## GitHub Pages

[Play online](https://codymc2025.github.io/isles-of-awe/) · [Field guide](https://codymc2025.github.io/isles-of-awe/guide.html) · [Screenshot](https://codymc2025.github.io/isles-of-awe/preview.png)

The public repository serves `index.html`, `guide.html` and `preview.png` from the root of `main`. The scripts and CSS stay in `src/isles`. The CSS resolves the original images and font relative to its own directory. Check paths with `python3 tests/isles-pages.py`. Pass the Pages URL as the first argument to compare the deployed files with the local checkout.

The [earlier Sites demo](https://isles-of-awe.newwayalberta.chatgpt.site) remains on hosting revision `aeef176` with gameplay from `44db352`. The two websites have separate browser storage. Publishing to GitHub Pages leaves the Sites demo unchanged.

## Goal 1 · Twenty powers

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

**Next open question** · Is goal 1 approved so work can begin on the year-twelve titles and story recaps?

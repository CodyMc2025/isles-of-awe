# Isles of Awe

[Play from the source](src/isles/index.html) · [Guide](docs/ISLES-PLAY.md) · [Story](docs/ISLES-STORY.md) · [Roadmap](docs/ISLES-ROADMAP.md) · [Milestone](https://github.com/CodyMc2025/isles-of-awe/milestone/1)

This is a self-contained, playable prototype. The first code revision is `44db352`. Gameplay and rendering live in `src/isles`, browser and simulation checks in `tests`, story proposals and visual targets in `docs`. Generate a portable game with `python3 tools/package_isles.py`. Only four assets are imported. Their hashes, sources and notices are in [credits](assets/credits.csv).

## Public demo

[Play online](https://isles-of-awe.newwayalberta.chatgpt.site) · [Field guide](https://isles-of-awe.newwayalberta.chatgpt.site/guide) · [Screenshot](https://isles-of-awe.newwayalberta.chatgpt.site/preview.png)

The repository remains private. Sites published a separate static build at hosting revision `aeef176` with the same gameplay as `44db352`. All 19 public files responded successfully without login. The hosted browser loaded both continents, the guide and the Rain control. The artwork, style sheet and JavaScript matched the staged files. The site serves the guide at `/guide`.

The hosting project is `appgprj_6b2f4fdc5cd08191a230eecbb2d62d14`. Stage the demo with `python3 tools/stage_demo.py`. Publish from the dedicated Sites checkout. Do not deploy the repository root. GitHub pushes and Sites publication are separate operations.

## Confirmed direction

One divine act each year affects both shores. Twenty powers cover miracles, wrath, chaos and legends. Each shore tracks population, food, fear, love, faith, illness, converts and construction. Both traditions have three visible sites. A change in worship preserves construction. The next milestone explores how a first miracle passes from one family to another across the strait.

## Checked on the first code revision

- The story, saga and worship checks passed. They cover choices, save replay, hero rebirth, migration, the sea route, both paths of worship, and 40 simulated reigns of 120 years.
- The standalone game passed the offline Chromium browser suite with keyboard and mouse at 1440 × 850 and emulated touch at 390 × 844 and 844 × 390. Physical phones still need testing.
- The [preview script](tests/isles-preview.cjs) checks the source at both camera distances and both phone orientations. Run `node tests/isles-preview.cjs` to capture new screenshots inside `dist`. It uses an isolated profile.
- The portable game's SHA-256 is `98509bbd58bd866ffc047bf969f9233e21f25775d5706dfcc1aac8b3b1e8283d`.

**Next open question** · Should the old congregation survive underground when a city turns to fear?

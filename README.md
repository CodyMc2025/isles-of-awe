# The Hand

You are a god with a hand, not a menu. Reach into a living 3D island and grab, carry or throw anything on it: trees, boulders, huts, sheep and very surprised villagers.

**[Found a village in The Bellseed Isles](https://codymc2025.github.io/isles-of-awe/)** · [Continue a saved game](https://codymc2025.github.io/isles-of-awe/god-game/)

Start with two people. Hold a log or stone and set it near the shrine. Once the first family lands, bring food, tend the garden or shelter your people with Aura to invite the next one. Light and Dark can both protect your village.

[Practise the first wolf warning](https://codymc2025.github.io/isles-of-awe/god-game/?founders&watch) · [Play the guided story](https://codymc2025.github.io/isles-of-awe/god-game/?new)

A fresh start uses an empty slot. If all three are full, choose **Pause → Save now** to select a slot yourself.

**[Play The Hand](https://codymc2025.github.io/isles-of-awe/hand/)** · or download the repository and open [hand/index.html](hand/index.html). It runs offline.

| Do this | To |
| --- | --- |
| Hold left mouse on something | Grab it. Flick and let go to throw |
| Let go while still | Set it down gently |
| Drag empty ground | Pull yourself across the land |
| Right drag, wheel, WASD | Look around, zoom, fly |
| Double-click the ground | Fly down to that spot |

On a touch screen, use one finger to grab and two to zoom, turn and tilt.

This is an early prototype. The code is in [`hand/`](hand).

---

# Isles of Awe, the original card game

**[Play in your browser](https://codymc2025.github.io/isles-of-awe/classic.html)** · [Public field guide](https://codymc2025.github.io/isles-of-awe/guide.html) · [Full-size screenshot](https://codymc2025.github.io/isles-of-awe/preview.png)

**Two continents. One miracle a year.** Honeybank's wheat is dying. In Pinewatch, a wolf circles the sheep and three villagers have a fever. You can save the wheat, heal the sick or answer the wolf with lightning. The people across the water will remember what you chose.

Isles of Awe is a playable, original 3D god game with anime illustrations and a mischievous streak. Your first miracle can start a religion. Your first curse might convince a congregation to build you a dark temple. You can keep ruling as long as you like.

![A jade temple, bell tower, horned hall and dark temple across the strait](preview.png)

[Story treatment](docs/ISLES-STORY.md) · [Feature and graphics roadmap](docs/ISLES-ROADMAP.md) · [Player guide](docs/ISLES-PLAY.md) · [Test results](STATUS.md)

## Play offline

1. Choose **Code → Download ZIP** and extract the whole folder.
2. Open [classic.html](classic.html) in a WebGL browser. Keep the assets and source folders together.
3. Select **Rain** and tap Honeybank. Choose **Next year**, then cast **Heal** on Pinewatch. Tap the year to see what both tribes are building.

Everything runs locally. The browser saves your choices on this device when storage is available. No server, account or installation is needed to play an extracted copy.

## Explore both shores

Use the magnifier to visit Honeybank and Pinewatch. Look for the footbridges below the waterfalls, the farm plots along the harbour road and a second village around a striped fish stall on each shore. When the shore reaches Village, the fishing families replace their thatch with tiled roofs. Each shore keeps one prayer and one shared history.

## Try a different kind of god

| Group | Powers |
| --- | --- |
| Miracles | Rain, Heal, Followers, Bloom, Sanctify |
| Wrath | Smite, Flame, Hex, Plague, Cult |
| Chaos | Vampires, Zombies, Orcs, Dragon, Kraken |
| Legends | Bless hero, Prophet, Rebirth, War, Unite |

Call pilgrims, send a dragon to a hero, let a kraken cut off a war or unite the tribes long enough to build a bridge. Every twelve years the people give you a title. Choose **Keep ruling** to find out whether it sticks.

[The First Pilgrimage](https://github.com/CodyMc2025/isles-of-awe/milestone/1) tracks the next story and graphics experiments.

## A sky with two names

In the proposed story, a farmer’s granddaughter keeps a wet sock in a glass box. The family believes it caught the first drop of holy rain. Across the strait, a shepherd’s descendants say the very same rain was the sea crying for their lost sheep.

The current game already lets you shape how each shore worships. A church heals the sick. A cult hall gains converts. A temple feeds the village. Its dark counterpart strengthens the army. Bring love back and the congregation can rededicate its buildings without losing the work.

| Rain over the wheat | Pinewatch under the eclipse |
| --- | --- |
| ![Nell thanks the sky for rain](docs/screenshots/rain.png) | ![The cult hall and dark temple in inspection view](docs/screenshots/dark-temple.png) |

[Portrait view](docs/screenshots/portrait.png) · [More proposed rituals](docs/ISLES-IDEAS.md)

## Build and test

GitHub Pages serves the root of `main` with `.nojekyll`. `index.html` opens The Hand. Open `classic.html` for the card game, or `guide.html` to read the field guide. Keep local file paths relative so the game also works under `/isles-of-awe/`.

The [power catalog](src/isles/powers.js) supplies the 20 cards, the in-game book and the simulation. Each costs one annual prayer. Press **H** and expand a group to see its targets and combinations. A power’s ID is part of saved games, and its position within the group sets its number key.

Run `python3 tools/stage_demo.py` to stage the public web files in `dist/public-demo/dist`. Staging does not deploy changes.

Run `python3 tools/package_isles.py` to produce one portable `dist/Isles of Awe.html`. The packager checks the [asset hashes and notices](assets/credits.csv). Three.js, Barlow and both original illustration sheets are bundled. The terrain, architecture, creatures and effects are built in code.

```sh
node tests/isles-powers.cjs
node tests/isles-story.cjs
node tests/isles-saga.cjs
node tests/isles-worship.cjs
node tests/isles-world.cjs
python3 tests/isles-pages.py
```

To verify a deployment, run `python3 tests/isles-pages.py https://codymc2025.github.io/isles-of-awe/`. It compares the published game and guide, images, font, scripts and stylesheet with the local checkout.

For browser tests, install Playwright locally with `npm install --no-save playwright` and `npx playwright install chromium`. Run `node tests/isles-browser.cjs` for the source or `node tests/isles-browser.cjs "dist/Isles of Awe.html"` for the portable build. These checks run offline with keyboard, mouse and emulated touch.

Run `node tests/isles-detail.cjs` to compare WebGL triangle and draw counts in a phone-sized overview and close-up. Measuring 60 fps requires a physical device.

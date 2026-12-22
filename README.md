![A living 3D eye opens, looks around, and the camera dives through its pupil: past crystals, into a universe, up to a second eye, and back out.](docs/living-eye.webp)

<h1 align="center">Eyeverse</h1>

<p align="center">
  <strong>A living 3D eye that hears you, with a universe inside.</strong><br />
  This is not a video. It runs live in your browser.
</p>

<p align="center">
  <a href="#run-it">Run it</a> &nbsp;·&nbsp;
  <a href="#what-it-hears">What it hears</a> &nbsp;·&nbsp;
  <a href="#five-worlds">Five worlds</a> &nbsp;·&nbsp;
  <a href="#six-eyelids">Six eyelids</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="README.tr.md">Türkçe</a>
</p>

Speak and its pupil opens. Snap your fingers and a golden ring runs across the iris. Clap and the whole eye flinches, then blinks. Move the mouse and it follows you.

Then scroll. You pass through the pupil into a universe that keeps listening, all the way to a black hole that turns out to be another eye.

Built with **React Three Fiber**, custom **GLSL** and an **AudioWorklet**. Sound is analysed on your device. Nothing is recorded or sent.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer and a browser with WebGL 2.

```sh
git clone https://github.com/YildizDikme/eyeverse.git
cd eyeverse
npm ci
npm run dev -- --open
```

Press **Turn on microphone** and say something. No microphone at hand? Press <kbd>1</kbd> to <kbd>4</kbd> for test sounds.

For the production build, run `npm run build` and then `npm run preview`.

## What it hears

<p align="center">
  <img src="docs/preview.webp" width="720" alt="The pupil widens with a voice, a snap and a clap light the iris, then the camera travels through the pupil into space." />
  <br />
  <sub>Voice, snap, clap, then the way in. Captured from the production build with the built-in test sounds.</sub>
</p>

| Sound | What happens | Key |
| --- | --- | :---: |
| Speech | The pupil widens with every syllable, gold filaments light up | <kbd>1</kbd> |
| A raised voice | The pupil opens much further, measured against your own normal voice | <kbd>2</kbd> |
| Finger snap | A thin golden wave crosses the iris | <kbd>3</kbd> |
| Hand clap | A bright shock wave, a short jolt, then a blink | <kbd>4</kbd> |
| Music | A steady beat sends pulses through the scene | Microphone |

Sound changes how the scene looks. It never moves you: only scrolling does.

## The way in

![Four stages: the iris up close, the crystal tunnel behind the pupil, the universe, and the other eye.](docs/journey.webp)

The whole journey is one continuous camera path. Scroll back and it runs in reverse until the eye looks at you again.

## Five worlds

![Five planets side by side: Ember, Viridian, Amethyst, Mirror and Echo.](docs/worlds.webp)

Click a planet to fly there, then drag to circle it. Each one listens in its own way.

| Planet | How it listens |
| --- | --- |
| **Ember** | Low notes light its fissures |
| **Viridian** | Its night side glows as you speak |
| **Amethyst** | A snap runs around its rings |
| **Mirror** | Cut from the same stone as the iris |
| **Echo** | Its ring is your voice. Speak and it grows |

## Controls

| Input | Effect |
| --- | --- |
| Scroll, arrow keys, the marks on the right | Travel in and back out |
| Mouse | The eye follows. In space it looks around |
| Click a planet, or its name | Fly there. Drag to circle it, <kbd>Esc</kbd> or scroll to leave |
| Click anywhere else | A ripple. The eye blinks |
| **Settings** | Picture quality, choice of microphone, tuning to the room |

The interface is in English and Turkish.

**Microphone.** The button shows which microphone is open, and its ring moves with any sound, so you can tell at once whether the input works. Microphones need `localhost` or HTTPS. Previews inside other apps often block them, so open the page in the browser itself.

## Six eyelids

Eyeverse was built with **Claude Opus 5.6** in Claude Code, from one long brief and one reference picture. The first version took about an hour. The hard part was a blink.

![Six close-ups of the eyelid, numbered one to six. Five have visible faults, the sixth is the current one.](docs/lids.webp)

| | What was wrong | What fixed it |
| :---: | --- | --- |
| 1 | It stopped halfway down | One full blink for every occasion |
| 2 | The skin stretched like a balloon | A real lid does not stretch. It slides out of the crease |
| 3 | The inner corner stood still | The lid now comes down in one piece |
| 4 | Real and computed lashes overlapped | Only the lid moves, the skin around it stays |
| 5 | The skin ended in a hard line at the corner | It fades into the colour of the surrounding skin |
| 6 | | Lid, corner and surroundings are one |

The first test accepted a lid that was 80% closed. **The test passed while the eye blinked halfway.** A person saw it, the test did not. The current tests take screenshots and look for any part of the eye showing through closed lids.

I gave GPT-6.3 Astra the same brief and compared the two on camera, mistakes included: [YouTube, @YldzDikme](https://www.youtube.com/@YldzDikme) (in Turkish).

## How it works

```
microphone → AudioWorklet (Ear) → 10 ms frames and hits → Reactor → shared uniforms → every shader
scroll     → ScrollTrigger      → progress 0..1         → sampleJourney → camera and transitions
```

The two lines never meet. `Reactor` has no reference to scroll or camera, so no sound can move the visitor.

| Folder | What is in it |
| --- | --- |
| `src/audio` | Detection on the audio thread, so a slow frame cannot delay a clap |
| `src/core` | `Director.tsx` runs first in every frame. `reactor.ts` turns sound into motion, `journey.ts` is the camera path as a pure function, `quality.ts` picks the quality |
| `src/eye` | Eyeball, cornea, iris, lids and lashes |
| `src/universe` | Tunnel, crystals, nebula, planets and the black hole |
| `src/fx` | Baked textures and post-processing |
| `src/ui` | The interface |

Some details worth a look:

- **Cornea.** Every pixel of the iris refracts its own view ray, so depth and magnification follow from the optics.
- **Lids.** The skin rests on the eye as it stands. When the eye turns, the bulge of the cornea travels below the lid.
- **Black hole.** Light paths are integrated per pixel. Its disc is made from the iris you came through.
- **Echo.** Only the loudness and brightness of your voice are kept, in memory, to draw the ring.

[llms.txt](llms.txt) is a short map of the code, for people and for AI agents.

<details>
<summary><strong>Performance and quality tiers</strong></summary>

<br />

Quality is automatic. The app makes a first guess from the graphics card, then watches real frame times. When frames run long it lowers the resolution first, which causes no hitch, and only then the level of detail. On a strong device it climbs back carefully and never swings back and forth.

| Tier | Pixel budget | Antialiasing | Stars | Median frame |
| --- | ---: | :---: | ---: | ---: |
| Low, for older integrated graphics and phones | 0.9 M, down to 0.27 M | off | 9,000 | 2 ms |
| Medium | 1.9 M | 2× | 18,000 | 5 ms |
| High | 3.8 M | 4× | 32,000 | 9 ms |
| Ultra, only if you choose it | 7 M | 4× | 46,000 | not measured |

Frame times are from an Apple M4 Pro with a 1728×1117 window at 2×, with other programs running. A frame has 16.7 ms at 60 fps. Slower machines have not been measured. Force a tier with `?quality=low`, `medium`, `high` or `ultra`.

</details>

<details>
<summary><strong>Tests</strong></summary>

<br />

```sh
npm test                                     # sound detection on real recordings, scene logic
npm run test:browser                         # production build in Chrome with a fake microphone
node tests/performance.ts high 1728x1117@2   # frame times, after a build, nothing else running
```

29 unit tests and 35 browser checks. The browser tests need Google Chrome, and their GPU flags are set for macOS.

</details>

## Known limits

- One of the 25 recorded snaps and claps in the test set, a clap, is missed.
- It takes about two seconds of speech to learn your normal level.
- The reference picture shows an open eye. The closed lid takes its colour from there, relief and gloss are computed.
- Tested in Chrome on an Apple M4 Pro. Safari, Firefox, Windows and real phones have not been tested. If you try one, please [open an issue](https://github.com/YildizDikme/eyeverse/issues) and say how it went.

## License

The code is [MIT](LICENSE). Use it, change it, learn from it. If you build something with it, I would love to see it.

- `reference/eye.webp` is the picture supplied with the brief, made with ChatGPT. `scripts/` derives the iris, sclera and skin maps from it. Shape, light, refraction and movement are computed in 3D.
- The detectors in `src/audio` are adapted from [sonic-sculpture](https://github.com/YildizDikme/sonic-sculpture).
- The test recordings keep their own licences, listed in [tests/fixtures/README.md](tests/fixtures/README.md). The app does not ship them.
- Fonts: Marcellus and Hanken Grotesk, SIL Open Font License.

<p align="center">
  <br />
  Made by <a href="https://github.com/YildizDikme">Yıldız Dikme</a> &nbsp;·&nbsp;
  <a href="https://www.youtube.com/@YldzDikme">YouTube</a> &nbsp;·&nbsp;
  <a href="https://www.instagram.com/yldz_dikme/">Instagram</a> &nbsp;·&nbsp;
  <a href="https://t.me/yildizdikmeai">Telegram</a>
</p>

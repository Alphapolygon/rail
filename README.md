# Crisis Vector • Operation Silent Night

[Play on GitHub Pages](https://alphapolygon.github.io/rail/)

Krampus stole the sleigh with Holly, Santa’s girlfriend and chief mechanic, on board. Fight through Tinsel Town, the Workshop and the Sleighport Roof in a nine-stop portrait rail shooter. Shoot dark elves, duck to refill a nine-round pistol, and watch for red sights. Those shots hurt when the countdown ring closes. Intercept flying ornaments or take cover before they explode.

The route spans 22 waves. Within each stop, Santa automatically walks 15.5 metres to the next position after clearing a wave. The five split bridges are 29 metres long, bringing total walking distance to 269 metres. On the eight gift walks you can sidestep by using A/D, the arrow keys or the Move pedal. The camera returns to the centre before you need to shoot enemies. You can see the next fight through the opening under the catwalk. The clock stops during the walk, remaining drops are collected and combat resumes on **ACTION!**. On the first walk at each stop you can shoot three winged gifts. Bonus shots never use ammo or break a combo. Each gift earns 500 points. A perfect set earns another 1,500 and a shield that absorbs the next hit. Shields don’t stack and don’t protect against running out of time. Reduced camera motion removes the head bob and side sway.

At a fork, tap either side or use A/D or the arrow keys. The left armory grants three rockets and is the default when you skip a choice. On the right, two extra elves guard a 5,000-point bounty paid on clearing the stop. A snowman hides on the upper level in the opening wave at each stop. Find all nine for extra points. Every third one restores a heart or awards an additional 2,000 points at full health.

Four comic scenes play on first discovery, at deployment, after each district and at the end of the rooftop battle. Reading stops the clock. Skip Story silences the remaining comics for that attempt. The book on the title screen reopens unlocked scenes.

Ten gingerbread bruisers rush you with candy canes. One headshot or two body hits will crumble one. Get into cover early to stay safe or duck just as the blue DUCK! prompt appears. A last-second block reflects one attack, stuns a surviving attacker and earns 750 points. It takes a few ticks to get behind the barricade. Explosives can be blocked but never reflected.

## Sleigh Run

After every non-final stop, take Santa’s backup sleigh on a 30-second ride into the next fight. Eight routes run over the city, through factory districts and along frozen canals. Your ground timer, ammo and hearts stay safe. Hold the mouse or drag a finger to fire continuously, or tap individual pilots. Blue pilots take one hit, gold pilots take two. A kill earns 150 or 300 points multiplied by your chain, up to 5×. Letting a pilot escape resets the chain.

Meet the shield quota to carry a shield into the next fight. Air kills and points count on ranked runs. Ground accuracy only counts shots fired on foot. Choose **Land** to approach early, keeping the points earned so far. **Stage Select → Sleigh Run** is an unranked shortcut to the first flight. The last boss leads straight to the ending.

## Stars and Stage Select

Each completed stop opens the next in Stage Select. Earn one star for clearing, one for hitting the hidden snowman and one for losing no hearts. They accumulate across runs on this browser. All 27 stars unlock Golden Claus with gold snow, a gold reticle and tracer rounds. You can earn them in practice, where you start a fresh run from any open stop. Practice continues into later stops and unlocks comics. It never requests a ranking ticket or saves a score. Choose **Tap to Deploy** for ranked play.

## Controls

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Fire | Left click | Tap in the playfield |
| Fire SMG | Hold and aim | Hold and drag |
| Cover and reload | Hold Space or right mouse | Hold the pedal |
| Switch while in cover | Wheel or 1–4 | Tap the weapon name |
| Sleigh guns | Hold left click and aim | Hold and drag |
| Early landing | Click Land | Tap Land |
| Frost | F or click the snowflake | Tap Frost |
| Sidestep on gift walks | A/D or left/right | Slide along Move |
| Choose a bridge | A/D, left/right or click | Tap either side |
| Pause | P, Escape or pause icon | Pause icon |

Settings include toggle cover, reduced camera motion, sound, music and one-liners. The clock keeps running in cover. Clearing a stop adds 15 seconds. Headshots do double damage and add 500 points. Counter a red marksman during a warning for another 1,000. Consecutive kills multiply the kill award up to 5×. A miss, damage or a gap of 3.5 seconds ends the streak.

You start with one Frost charge. Use it during combat to freeze attacks and airborne grenades for 1.8 seconds. Enemies can enter the arena, but cannot fire. You can still aim, shoot, duck and reload. The timer keeps counting down. Nine kills refill the charge. The snowflake button shows the remaining time or charge progress.

Shoot fuel drums, hanging lights, hydrants, cracked walls and glass. Yellow elves drop limited ammunition. Shoot a pickup to equip it early or collect it automatically at the end of the wave. Each brass launcher on Krampus can be destroyed separately.

## Run locally

Use Node.js 22.13 or later in the Node 22 series and npm. In PowerShell, run these from the repository root.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [the local game](http://127.0.0.1:5188/rail/). Use a browser with WebGPU or WebGL 2. Sound starts on a user gesture. The local build stores device scores and preferences in browser storage. See [online scores](CLOUDFLARE.md) for a local Worker.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run test:browser
```

The last command serves the built files on a separate local port, then runs the desktop and phone layouts in headless Chrome. It requires installed Chrome. Set `PLAYWRIGHT_CHROMIUM=1` to use Playwright's installed Chromium instead. Screenshots go to the ignored `.test/browser/` directory. Run `npm.cmd run preview` to serve the built game yourself after stopping the dev server.

## Publish

[The Pages workflow](.github/workflows/pages.yml) runs tests and builds on pushes and pull requests. The main branch deploys only `dist/`. Use **Settings → Pages → Source → GitHub Actions**. The project path is `/rail/` in [vite.config.ts](vite.config.ts). For a fork, adjust the base path, allowed origin, widget hostname and score service. The public Actions variable `VITE_SCORE_ORIGIN` is read at build time. Rerun the workflow after changing it.

A game-only visual change needs a Pages deployment. A change to scoring, timing, controls, spawns or hitboxes also needs a replay version bump and a matching Worker deployment.

## Structure

- [game.ts](src/game.ts), [combat.ts](src/combat.ts) and [stage.ts](src/stage.ts) implement the fixed 120 Hz simulation shared by the client and verifier. Hits use camera-space analytical tests against actor volumes and the handful of blocking prop and platform planes.
- [renderer.ts](src/renderer.ts) uses Three.js WebGPU with its WebGL 2 fallback. [city.ts](src/city.ts) builds batched geometry. [textures.ts](src/textures.ts) bakes deterministic surfaces with emissive masks. [sprites.ts](src/sprites.ts) packs eight poses, costume palettes and procedural props. [effects.ts](src/effects.ts) draws foreground weapons, weather, particles and warning rings.
- The landmarks, city and aurora panoramas, title illustration, comic panels, character poses and foreground hand sprites are original generated artwork, served locally as WebP files. The lettering, HUD, props, environments and effects are generated from code or SVG. Oxanium and Space Mono ship through Fontsource under their SIL Open Font Licenses. See the license files under `node_modules/@fontsource/`.
- [flight.ts](src/flight.ts) defines replayable jet formations and hit tests. [flight-city.ts](src/flight-city.ts), [flight-renderer.ts](src/flight-renderer.ts) and [sleigh.ts](src/sleigh.ts) render each flight using the existing GPU renderer.
- [story.ts](src/story.ts) displays four two-panel comics. [trail.ts](src/trail.ts) tracks the three goals at each stop. The Stage Select artwork comes from the actual game renderer.
- [audio.ts](src/audio.ts) synthesizes the score and effects with Web Audio. No streaming media or runtime art CDN is required.
- The [Worker](worker/index.js), [proof checks](worker/protection.js) and [Turnstile loader](src/turnstile.js) adapt the separate ski project's score design. No ski data or credentials are required.

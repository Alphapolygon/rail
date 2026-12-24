# Online scores

The game is on [GitHub Pages](https://alphapolygon.github.io/rail/). The separate `crisis-vector-scores` Worker uses its own D1 database, Turnstile widget, player identity and receipt table. Its origin is [crisis-vector-scores.janne-piekkola.workers.dev](https://crisis-vector-scores.janne-piekkola.workers.dev). Opening that endpoint directly is expected to return an error. Play through the game to use the service.

## Production

[wrangler.jsonc](wrangler.jsonc) specifies the production database binding, rate limits and allowed game origin. The [schema](worker/schema.sql) is already installed. In GitHub, the public Actions variable `VITE_SCORE_ORIGIN` contains just the HTTPS Worker origin without a trailing slash. The game adds the API paths. Never put private credentials in a Vite variable.

Run `npx.cmd wrangler@4 deploy` in the project root to publish a Worker change from the correct Cloudflare account. The three Worker secrets are `RUN_SECRET`, `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET`. Rotating the signing secret invalidates unsubmitted runs. A replacement managed Turnstile widget should allow only `alphapolygon.github.io`, with pre-clearance off. Store a replacement value through `npx.cmd wrangler@4 secret put NAME`. Do not paste it in chat or commit it. The Worker returns the public site key to the game on ticket issuance.

### Verification and storage

Deploying into combat starts a fifteen-minute ticket. The server signs the player identity, origin, replay version, start and run ID. Playing works if the server is unreachable. The game does not automatically publish a score. A player can enter three initials at the end and choose Post Score. An offline start or a very long pause can prevent publication.

The Worker checks the original input stream using the same fixed-step game code. It rejects forged score fields, illegal commands, impossible timing and duplicate receipts. Turnstile is checked against the game hostname, action and ticket ID. Duplicate retries from the same player and ticket are safe. This verifies that a run was possible. A scripted run and multiple browser identities remain possible.

The public rankings contain initials, points, kills, stops cleared and a country code derived from the connection. D1 stores a hash of the random device token, personal bests, timestamps and verification receipts. It does not store raw replays, player IP addresses or Turnstile tokens. Clearing site data removes the local identifier and local records. Posted results remain on the server.

World and Country track best score and most kills independently. Weekly boards reset Monday at midnight UTC. Ties favor earlier runs. A viewer can see the first 100 and their own rank even if lower. Only the Device tab is available without a score URL.

## Isolated local testing

Set `VITE_SCORE_ORIGIN=http://127.0.0.1:8794` in a gitignored `.env.local` and restart Vite. Run the following in a second PowerShell session. Always keep `--local` for tests. The public Cloudflare test pair is accepted only with the loopback host and origin below. Turnstile still requires network access.

```powershell
npx.cmd wrangler@4 d1 execute crisis-vector-scores --local --file=worker/schema.sql
$key = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
npx.cmd wrangler@4 dev --local --ip 127.0.0.1 --port 8794 --var GAME_ORIGIN:http://127.0.0.1:5188 --var LOCAL_COUNTRY:FI --var TURNSTILE_SITE_KEY:1x00000000000000000000AA --var TURNSTILE_SECRET:1x0000000000000000000000000000000AA --var "RUN_SECRET:$key"
```

Open [the local game](http://127.0.0.1:5188/rail/). The browser test server on port 5192 is separate. The Node tests use SQLite in memory, real ticket signing and a simulated Siteverify response, with no production requests. Remove the local environment override before making a manual production build.

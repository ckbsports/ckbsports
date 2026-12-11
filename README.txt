CKBSPORTS — Daily streaks + community results

1. Copy the contents of public/ into your existing repository's public/ folder. Do not delete any other public files (especially data/, analytics.js, sounds.js, sounds/, and credits.html). The homepage, four games and privacy page are updated, and community.js is new. Streaks work without any server setup. Community dialogs show unavailable until the API is deployed.

2. Copy backend/ into the repository root. This contains the new Worker, SQL schema, sample Wrangler config and local tests. Do NOT place backend/ inside public/.

3. From your repository root, in PowerShell (with Node.js installed and signed into the correct Cloudflare account), run:
   npx wrangler login
   npx wrangler d1 create ckbsports-community
   Copy the returned database_id into backend/wrangler.community.jsonc, replacing REPLACE_WITH_YOUR_D1_DATABASE_ID. If a database with that name already exists, use its ID instead.
   npx wrangler d1 execute ckbsports-community --remote --file backend/schema.sql --config backend/wrangler.community.jsonc

4. IMPORTANT: the example configuration assumes the existing ckbsports Worker serves ./public with no other Worker code. Review/merge any existing Wrangler configuration, custom domain/routes, bindings and scheduled triggers before deploying. Preserve the existing custom domain ckbsports.app and repository deployment integration; if the current Worker already has server code, merge the community handler into that code rather than replacing it. Update the Cloudflare Workers Builds deploy command from the old static-assets-only command to:
   npx wrangler deploy --config backend/wrangler.community.jsonc
   The database ID is a binding identifier, not a password. Do not commit API tokens. Commit and push the public and backend files. Check the deployment log and confirm the custom domain remains attached. Alternatively use the same deploy command from the repository root for a manual deployment after merging the config. Subsequent automated deployments must use that configuration too.

5. On the deployed site, finish today's daily challenge, choose COMMUNITY RESULTS, then SUBMIT MY RESULT. Check that one result appears and that re-opening/submitting does not double count. Test a separate browser to confirm cross-browser aggregates. Test homepage progress and streaks as well. The API compares only the same daily date, game, position, and exact challenge fingerprint. Past challenges are read-only. No results are fabricated.

Local test commands (Node.js 22+; SQLite is experimental in Node 22):
   node backend/test-community.mjs
   node backend/test-streaks.cjs

Design notes: Daily streak = at least one of ten current daily challenges completed before reset; perfect-day streak = all ten. Current streak stays alive until today's deadline. Existing timestamped history can backfill earlier days; older Salary Cap records without completion timestamps cannot reliably backfill earlier streak days. No cloud sync for personal streaks. Daily reset remains 05:00 UTC (midnight EST year-round). Future Salary Cap history records now include a timestamp.

Community results are opt-in and self-reported, not verified competitive scores. The server accepts only today's submissions, validates the shape/range and allows one result per browser identifier per daily game/position. It stores scores or numerical choice indexes, not player-name strings. Score histograms, average, perfect rate and tie-inclusive percentile are based on submitted results only. The backend's scheduled cleanup deletes records with challenge dates older than 90 days. The updated privacy page is a draft for review. The database binding and cron must be deployed and checked. Clearing local storage can circumvent the browser-level deduplication; this is not strong anti-cheat protection. Before competitive leaderboards/prizes, implement authoritative server scoring and abuse protection (e.g. rate limiting/Turnstile). The current server accepts client-supplied scores/fingerprints. Local SQLite tests and JavaScript syntax checks passed; Cloudflare production deployment, actual browser visuals and network behavior were not tested here.

Sound fix: Stat Sniper now loads the shared sounds.js, analytics.js and community.js scripts (its earlier HTML omitted explicit head/body closing tags). The shared sound handler already matches button.choice. The sound and analytics assets are included for convenience. Browser audio playback and live API deployment have not been verified.

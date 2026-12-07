# CKBSPORTS — Phase 4.5

Deployable static games with a daily NFL statistics pipeline. Includes One Has to Go V9 and Stat Sniper V13. No API key or dedicated application server required.

## One-time setup (GitHub Pages)
1. Create a GitHub repository and upload **the contents of this folder**, including the hidden `.github/workflows/stats.yml` file, to its default branch. GitHub Pages on free plans generally requires a public repository. Do not upload credentials. A local Git client is convenient for preserving the hidden folder.
2. Open repository Settings > Pages. Under Build and deployment, choose **GitHub Actions** as the source. Make sure Actions are enabled and the workflow is permitted to commit to the default branch (branch protection must allow the bot's push). The workflow requests repository contents, Pages and OIDC permissions explicitly.
3. Open Actions > Update NFL stats and deploy games > Run workflow. Confirm that the update and deployment succeed; the deployment URL appears in the job/environment. If the job reports a feed failure after deployment, the fallback data is still published; inspect the job log before announcing the site. Do not treat the provided seed data as a verified live feed.
4. In your GitHub notification settings, enable Actions failure notifications. Confirm delivery with a test failure if desired. GitHub scheduling is best effort, can be delayed, and may be disabled for inactive public repositories (check Actions periodically). A custom domain is optional.
5. Use the hosted games' Settings > Recording Mode for recordings with automatic stats. The standalone HTML files work offline with the embedded December 3 snapshot, not live updates.

## How it works
- Every day at 11:17 UTC (5:17 AM CST / 6:17 AM CDT), the workflow downloads the nflverse regular-season CSV, validates and ranks QB/RB/WR by passing/rushing/receiving yards, and publishes the top 35/35/45 with stable nflverse IDs. Fullbacks and halfbacks are grouped with RBs. Team means most recent team in the feed, not a live roster lookup.
- Data source: https://github.com/nflverse/nflverse-data/releases (stats_player release, `stats_player_reg_<year>.csv`). Documentation: https://nflreadr.nflverse.com/reference/load_player_stats and https://nflreadr.nflverse.com/articles/nflverse_data_schedule.html. nflverse-data is distributed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/. CKBSPORTS filters and ranks the data. Review underlying data terms before public use. No new photo/logo rights are granted.
- `public/data/stats.json` is the shared versioned bundle. Content hashes prevent duplicate snapshots; previous snapshot arrays and daily assignments must never be edited. The daily reset is midnight UTC; the updater assigns tomorrow's puzzle in advance, not today's. Dates through Dec 6, 2026 use the original Nov 30 snapshot, Dec 7 uses the Dec 3 snapshot. Later dates are explicitly assigned. Missed dates are filled with the last known data on the next successful workflow run. A day not yet assigned is unavailable on the hosted games rather than generated inconsistently. Existing sessions keep their original snapshot. The browser caches the bundle and polls every five minutes while open; new runs use the latest loaded snapshot. An unavailable feed does not prevent unlimited play.
- The pipeline uses regular-season data only; from January through August it keeps the previous calendar year's season. In September it attempts the new season, but keeps the last usable season until all three positive-yardage pools are large enough. It rejects missing/duplicate IDs, malformed values, missing teams, incomplete pools, and same-season aggregate drops above 25%. These checks do not prove every value is correct. `as_of` for automated data means first retrieval date, not a guarantee of game coverage.
- If the feed fails, the updater keeps the prior snapshot and assigns tomorrow's daily using it. The workflow deploys fallback data then fails visibly for GitHub notifications. A manual rerun may update unlimited data but will not overwrite any assigned daily.
- Images remain subject to the Phase 4 controls and licensing limitations. The updater doesn't download or license player photos. The public site can run without them.

## Local checks
`python -m unittest discover -s scripts -p 'test_*.py'`

`python scripts/update_stats.py --dry-run` (requires internet; does not write the database).

`python -m http.server 8000 --directory public` then visit http://localhost:8000. Do not publish synthetic test data. A genuine live update was not possible in the development environment due to blocked DNS/network access; verify the first workflow run and inspect the resulting stats. If the feed changes format, the updater fails closed until repaired.

## Maintenance
No routine manual data entry is intended. Review persistent failures, provider changes, hosting quotas, repository inactivity, and image rights. The current JSON bundle grows as distinct snapshots accumulate; monitor its size and split into an immutable per-snapshot archive plus a small manifest as traffic/history grows. Browser local storage is quota-limited and device-specific. For guaranteed globally synchronized archives, a deployed manifest is authoritative; standalone offline HTML previews are not authoritative for future daily puzzles.

## Interface revision
Data attribution is on public/credits.html, linked from the landing page. Keep that credit accessible. External player images remain available for local file previews; set PUBLIC_IMAGES_LICENSED=true in each game only after securing public usage rights. No user-facing image toggle or recording-mode toggle remains.

# CKBsports shared NBA data

Compiled 2026-12-21. Season statistics are limited to completed 2025-26 and earlier; includes original NBA/BAA records, excludes ABA. Draft-only identities may not have played in the NBA; use playedNBA flag.

Source facts: Basketball-Reference, via sumitrodatta/bball-reference-datasets. Player and team IDs: nba_api static dataset. Original source CSV files are not included.

NBA CDN headshots/team logos are referenced, not redistributed; availability and usage permissions must be reviewed before publication. Unmatched/failed images use team abbreviation or logo.

The 30 daily rankings are derived from the source facts; player stats are regular-season totals. Multi-team seasons use the total row once. Team hint is most games played, with all team abbreviations shown. Franchise totals sum team stints only. Ties at the tenth cutoff are excluded.

NBA player ID matches use normalized exact names when unique; manually mapped Jimmy Butler, Johnny Davis (2022), and Kevin Knox (2018) for launch. No guarantee of availability for every historical headshot.

## Source files and SHA-256

- totals.csv: https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/Player%20Totals.csv
  SHA256: 8b8233f6af13e0bfb11dc48a3e71363bdd9c97c62a1548038f1f8995390c41ac

- draft.csv: https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/Draft%20Pick%20History.csv
  SHA256: 2730ea9ca01bb2b06e43a1cf21326d784c44d892c3bc05565b9c27f75407a464

- awards.csv: https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/Player%20Award%20Shares.csv
  SHA256: 2d7b59bfce52548467d4071c7bb242e6bf098e73e5b2f5d74b904b8d4001e643

- career.csv: https://raw.githubusercontent.com/sumitrodatta/bball-reference-datasets/master/Data/Player%20Career%20Info.csv
  SHA256: 18a07c47d9d6ab79cf9102088a08eec08fea787cd8e978f21eb59ecdd115f132

- nba_ids.py: https://raw.githubusercontent.com/swar/nba_api/master/src/nba_api/stats/library/data.py
  SHA256: 656d716226ad3a9a466698298a2c8f44d762a09e0d7b8faf62af0109fd959502

## 90-day update (2026-12-21)

The above 30-day schedule description is historical. The new schedule runs
December 22–March 21 with 90 challenges per sport. Regular-season counts,
per-game ratios and qualified rate categories use raw totals and unrounded
ratio comparisons; an alphabetical cutoff rule handles equal totals when
needed. Personal fouls were added from the upstream Player Totals CSV.

Additional event evidence:
- https://www.nba.com/news/history-finals-mvp-winners
- https://www.nba.com/news/2025-2026-regular-season-awards
- StatMuse: most points by a player in a regular season game from 2015-16
  to 2025-26; most points by a player in a playoff game from 2000-01 to 2025-26.
  Each player's best only. Ties at the tenth-place cutoff use alphabetical
  sorting of the returned candidates. Draft data prior to the modern era is
  incomplete, so the undrafted challenge is restricted to 1990 onward NBA debuts.
- NBA player IDs verified against the nba_api static ID dataset for ambiguous
  Glen Rice, Patrick Ewing, Robert Williams III, Ron Holland II and Egor Dëmin.

NFL rankings are computed from the user-supplied name-rush-expanded-evidence.zip
(nflverse, stats_reg 2000–2025, stats_week, draft and player records).
Historic franchise rankings supplement the original three approved franchise
challenges with StatMuse through-2025 franchise player totals. NFL award records
use Associated Press voting and Pro-Football-Reference award history:
https://www.pro-football-reference.com/awards/ap-nfl-mvp-award.htm
https://www.pro-football-reference.com/awards/ap-offensive-rookie-of-the-year-award.htm
https://www.pro-football-reference.com/awards/ap-defensive-rookie-of-the-year-award.htm
https://www.pro-football-reference.com/awards/ap-offensive-player-of-the-year.htm
https://www.pro-football-reference.com/awards/ap-defensive-player-of-the-year.htm
https://www.si.com/nfl/how-close-lamar-jackson-finished-josh-allen-2024-nfl-mvp-voting
Corrected 2024 MVP voting points cross-checked with NFL.com.
8b8233f6af13e0bfb11dc48a3e71363bdd9c97c62a1548038f1f8995390c41ac  /tmp/top90/totals.csv
2d7b59bfce52548467d4071c7bb242e6bf098e73e5b2f5d74b904b8d4001e643  /tmp/top90/awards.csv

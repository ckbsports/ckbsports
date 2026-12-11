CREATE TABLE IF NOT EXISTS community_results (
 browser_id TEXT NOT NULL, day TEXT NOT NULL, game TEXT NOT NULL, position TEXT NOT NULL, challenge_hash TEXT NOT NULL,
 score REAL, vote TEXT, votes TEXT,
 PRIMARY KEY(browser_id,day,game,position)
);
CREATE INDEX IF NOT EXISTS community_challenge_idx ON community_results(day,game,position,challenge_hash);

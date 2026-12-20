CREATE TABLE IF NOT EXISTS vote_revisions (
  vote_id TEXT PRIMARY KEY,
  revision INTEGER NOT NULL DEFAULT 1,
  last_edit_day TEXT
);

CREATE TABLE IF NOT EXISTS pvc_counts (
  status TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS candidate_counts (
  candidate_id TEXT NOT NULL,
  pvc_status TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (candidate_id, pvc_status)
);

CREATE TABLE IF NOT EXISTS state_counts (
  state_code TEXT NOT NULL,
  pvc_status TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (state_code, pvc_status)
);

CREATE TABLE IF NOT EXISTS ip_buckets (
  ip_hash TEXT NOT NULL,
  day_bucket TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, day_bucket)
);

INSERT OR IGNORE INTO pvc_counts (status, count) VALUES ('yes', 0), ('no', 0), ('dont_care', 0);

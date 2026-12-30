CREATE TABLE broward_brief (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  checked_at TEXT NOT NULL,
  source_records TEXT NOT NULL,
  brief TEXT NOT NULL
);

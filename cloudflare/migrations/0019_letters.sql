-- No account, session, IP or device identifier is stored with a letter.
CREATE TABLE IF NOT EXISTS letters (
 id TEXT PRIMARY KEY NOT NULL,
 program TEXT NOT NULL,
 name TEXT NOT NULL,
 body TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS letters_created_at ON letters(created_at);
CREATE INDEX IF NOT EXISTS letters_queue ON letters(program, created_at);
CREATE TABLE IF NOT EXISTS letter_production_slots (
 production_date TEXT PRIMARY KEY NOT NULL,
 letter_id TEXT UNIQUE REFERENCES letters(id) ON DELETE SET NULL,
 created_at INTEGER NOT NULL
);

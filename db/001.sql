PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS accounts(
 slug TEXT PRIMARY KEY, secret TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
 profile TEXT NOT NULL, plan TEXT DEFAULT 'Basic', expiry TEXT DEFAULT '', payments TEXT DEFAULT '[]',
 ledger TEXT NOT NULL DEFAULT '{"orders":[],"expenses":[],"stock":[]}', revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, slug TEXT REFERENCES accounts(slug), expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS requests(id INTEGER PRIMARY KEY, bakery TEXT, contact TEXT, plan TEXT, created INTEGER);

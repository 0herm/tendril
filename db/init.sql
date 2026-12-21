CREATE TABLE IF NOT EXISTS Users (
    id INTEGER PRIMARY KEY,
    region TEXT NOT NULL DEFAULT 'GB',
    language TEXT NOT NULL DEFAULT 'en-GB',
    original_title INTEGER NOT NULL DEFAULT 0,
    include_adult INTEGER NOT NULL DEFAULT 0,
    timezone TEXT NOT NULL DEFAULT 'Europe/London',
    subscription TEXT DEFAULT NULL,
    streaming_providers TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS Credentials (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    public_key BLOB NOT NULL,
    counter INTEGER NOT NULL DEFAULT 0,
    device_type TEXT NOT NULL DEFAULT 'singleDevice',
    backed_up INTEGER NOT NULL DEFAULT 0,
    transports TEXT,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS Challenges (
    id INTEGER PRIMARY KEY,
    challenge TEXT NOT NULL UNIQUE,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS Sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Lists (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS Media (
    id INTEGER PRIMARY KEY,
    tmdb_id INTEGER NOT NULL,
    type TEXT CHECK (type IN ('movie', 'show')),
    added_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    list_id INTEGER REFERENCES Lists(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Watched (
    id INTEGER PRIMARY KEY,
    tmdb_id INTEGER NOT NULL,
    type TEXT CHECK (type IN ('movie', 'show')),
    added_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    name TEXT NOT NULL,
    watched_seasons TEXT DEFAULT '[]',
    total_seasons INTEGER,
    show_status TEXT,
    episode_counts TEXT,
    rating INTEGER CHECK (rating BETWEEN 1 AND 5)
);

INSERT INTO Lists (name) SELECT 'Want to Watch' WHERE NOT EXISTS (SELECT 1 FROM Lists);

CREATE INDEX IF NOT EXISTS watched_tmdb_id_idx ON Watched (tmdb_id);

CREATE TABLE IF NOT EXISTS NotificationLog (
    id INTEGER PRIMARY KEY,
    type TEXT NOT NULL,
    tmdb_id INTEGER,
    meta TEXT,
    notif_title TEXT,
    notif_body TEXT,
    notif_url TEXT,
    sent_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS notificationlog_unique
    ON NotificationLog (type, tmdb_id, COALESCE(meta, ''))
    WHERE tmdb_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS EpisodeTicks (
    tmdb_id INTEGER PRIMARY KEY,
    episodes TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS NotifyOff (
    kind TEXT PRIMARY KEY CHECK (kind IN ('episodes', 'movies', 'collections'))
);

CREATE TABLE IF NOT EXISTS FollowedCollections (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    added_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  friend_code TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS player_recovery (
  player_id TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  recovery_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS player_sessions (
  token_hash TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_player_sessions_player ON player_sessions(player_id);
CREATE INDEX IF NOT EXISTS idx_player_sessions_expiry ON player_sessions(expires_at);

CREATE TABLE IF NOT EXISTS friendships (
  player_low TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  player_high TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (player_low, player_high),
  CHECK (player_low < player_high)
);

CREATE TABLE IF NOT EXISTS friend_requests (
  id TEXT PRIMARY KEY,
  from_player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  to_player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (from_player_id, to_player_id),
  CHECK (from_player_id <> to_player_id)
);
CREATE INDEX IF NOT EXISTS idx_friend_requests_incoming ON friend_requests(to_player_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_friend_requests_outgoing ON friend_requests(from_player_id, status, created_at);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('direct', 'group')),
  title TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  owner_id TEXT REFERENCES players(id) ON DELETE SET NULL,
  direct_key TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at INTEGER NOT NULL,
  last_read_at INTEGER NOT NULL DEFAULT 0,
  left_at INTEGER,
  PRIMARY KEY (conversation_id, player_id)
);
CREATE INDEX IF NOT EXISTS idx_conversation_members_player ON conversation_members(player_id, left_at);
CREATE INDEX IF NOT EXISTS idx_conversation_members_conversation ON conversation_members(conversation_id, left_at);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text')),
  created_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_time ON messages(conversation_id, created_at, id);

CREATE TABLE IF NOT EXISTS group_invites (
  code TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  max_uses INTEGER NOT NULL DEFAULT 50,
  use_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_group_invites_conversation ON group_invites(conversation_id);

CREATE TABLE IF NOT EXISTS social_rate_limits (
  rate_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);

-- Instagram uses the authenticated player id, never the LINE display profile.
CREATE TABLE IF NOT EXISTS ig_profiles (
 uid TEXT PRIMARY KEY, handle TEXT UNIQUE NOT NULL, name TEXT NOT NULL, bio TEXT NOT NULL, avatar TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ig_follows (
 src TEXT NOT NULL, dst TEXT NOT NULL, PRIMARY KEY(src,dst)
);
CREATE INDEX IF NOT EXISTS ig_followers ON ig_follows(dst,src);
CREATE TABLE IF NOT EXISTS ig_photos (
 id TEXT PRIMARY KEY, uid TEXT NOT NULL, caption TEXT NOT NULL, photo TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ig_gallery ON ig_photos(uid,created DESC);
CREATE TABLE IF NOT EXISTS ig_mail (
 id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT NOT NULL, dst TEXT NOT NULL, message TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ig_thread ON ig_mail(src,dst,id);
CREATE INDEX IF NOT EXISTS ig_received ON ig_mail(dst,seen);

CREATE TABLE IF NOT EXISTS ig_photo_likes (
 photo TEXT NOT NULL REFERENCES ig_photos(id) ON DELETE CASCADE,
 uid TEXT NOT NULL REFERENCES ig_profiles(uid) ON DELETE CASCADE,
 PRIMARY KEY(photo,uid)
);
CREATE TABLE IF NOT EXISTS ig_photo_comments (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 photo TEXT NOT NULL REFERENCES ig_photos(id) ON DELETE CASCADE,
 uid TEXT NOT NULL REFERENCES ig_profiles(uid) ON DELETE CASCADE,
 body TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ig_photo_discussion ON ig_photo_comments(photo,id);

CREATE TABLE IF NOT EXISTS ig_comment_links (
 cid INTEGER PRIMARY KEY REFERENCES ig_photo_comments(id) ON DELETE CASCADE,
 parent INTEGER NOT NULL REFERENCES ig_photo_comments(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS ig_comment_hearts (
 cid INTEGER NOT NULL REFERENCES ig_photo_comments(id) ON DELETE CASCADE,
 uid TEXT NOT NULL REFERENCES ig_profiles(uid) ON DELETE CASCADE,
 PRIMARY KEY(cid,uid)
);

CREATE TABLE IF NOT EXISTS ig_stories (
 id TEXT PRIMARY KEY, uid TEXT NOT NULL, caption TEXT NOT NULL, photo TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ig_story_owner ON ig_stories(uid,created);
CREATE INDEX IF NOT EXISTS ig_expiry ON ig_stories(created);
CREATE TABLE IF NOT EXISTS ig_story_views (
 story TEXT REFERENCES ig_stories(id) ON DELETE CASCADE, uid TEXT NOT NULL, PRIMARY KEY(story,uid)
);
CREATE TABLE IF NOT EXISTS ig_clips (
 id TEXT PRIMARY KEY, uid TEXT NOT NULL, mime TEXT NOT NULL, parts INTEGER NOT NULL, created INTEGER NOT NULL, ready INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ig_pending_clip ON ig_clips(ready,created);
CREATE TABLE IF NOT EXISTS ig_parts (
 clip TEXT REFERENCES ig_clips(id) ON DELETE CASCADE, idx INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(clip,idx)
);
CREATE TRIGGER IF NOT EXISTS ig_clear_story AFTER DELETE ON ig_stories BEGIN DELETE FROM ig_clips WHERE id=OLD.id; END;
CREATE TRIGGER IF NOT EXISTS ig_clear_reel AFTER DELETE ON ig_photos BEGIN DELETE FROM ig_clips WHERE id=OLD.id; END;

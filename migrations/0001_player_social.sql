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

CREATE TABLE IF NOT EXISTS ig_dialog (
 owner TEXT NOT NULL, peer TEXT NOT NULL, decision TEXT NOT NULL, PRIMARY KEY(owner,peer)
);
CREATE TABLE IF NOT EXISTS ig_activity (
 id INTEGER PRIMARY KEY AUTOINCREMENT, dst TEXT NOT NULL, actor TEXT NOT NULL, kind TEXT NOT NULL,
 photo TEXT REFERENCES ig_photos(id) ON DELETE CASCADE,
 cid INTEGER REFERENCES ig_photo_comments(id) ON DELETE CASCADE,
 created INTEGER NOT NULL DEFAULT (CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)), seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ig_activity_dst ON ig_activity(dst,id);
CREATE INDEX IF NOT EXISTS ig_activity_photo ON ig_activity(photo);
CREATE INDEX IF NOT EXISTS ig_activity_cid ON ig_activity(cid);
CREATE TRIGGER IF NOT EXISTS ig_notice_follow AFTER INSERT ON ig_follows WHEN NEW.src<>NEW.dst BEGIN
 INSERT INTO ig_activity(dst,actor,kind) VALUES(NEW.dst,NEW.src,'follow');
END;
CREATE TRIGGER IF NOT EXISTS ig_notice_unfollow AFTER DELETE ON ig_follows BEGIN
 DELETE FROM ig_activity WHERE dst=OLD.dst AND actor=OLD.src AND kind='follow';
END;
CREATE TRIGGER IF NOT EXISTS ig_notice_like AFTER INSERT ON ig_photo_likes BEGIN
 INSERT INTO ig_activity(dst,actor,kind,photo) SELECT uid,NEW.uid,'like',id FROM ig_photos WHERE id=NEW.photo AND uid<>NEW.uid;
END;
CREATE TRIGGER IF NOT EXISTS ig_notice_unlike AFTER DELETE ON ig_photo_likes BEGIN
 DELETE FROM ig_activity WHERE photo=OLD.photo AND actor=OLD.uid AND kind='like';
END;
CREATE TRIGGER IF NOT EXISTS ig_notice_comment AFTER INSERT ON ig_photo_comments BEGIN
 INSERT INTO ig_activity(dst,actor,kind,photo,cid,created) SELECT uid,NEW.uid,'comment',id,NEW.id,NEW.created FROM ig_photos WHERE id=NEW.photo AND uid<>NEW.uid;
END;
CREATE TRIGGER IF NOT EXISTS ig_notice_reply AFTER INSERT ON ig_comment_links BEGIN
 INSERT INTO ig_activity(dst,actor,kind,photo,cid,created)
 SELECT parent.uid,c.uid,'reply',c.photo,c.id,c.created FROM ig_photo_comments c JOIN ig_photo_comments parent ON parent.id=NEW.parent
 JOIN ig_photos p ON p.id=c.photo WHERE c.id=NEW.cid AND parent.uid<>c.uid AND parent.uid<>p.uid;
END;
CREATE TRIGGER IF NOT EXISTS ig_notice_heart AFTER INSERT ON ig_comment_hearts BEGIN
 INSERT INTO ig_activity(dst,actor,kind,photo,cid) SELECT uid,NEW.uid,'heart',photo,id FROM ig_photo_comments WHERE id=NEW.cid AND uid<>NEW.uid;
END;
CREATE TRIGGER IF NOT EXISTS ig_notice_unheart AFTER DELETE ON ig_comment_hearts BEGIN
 DELETE FROM ig_activity WHERE cid=OLD.cid AND actor=OLD.uid AND kind='heart';
END;

 
-- Web Push devices and scheduled proactive LINE notifications.
CREATE TABLE IF NOT EXISTS line_push_devices (
  device_id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  subscription_json TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_line_push_devices_enabled ON line_push_devices(enabled, updated_at);

CREATE TABLE IF NOT EXISTS line_push_queue (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL REFERENCES line_push_devices(device_id) ON DELETE CASCADE,
  character_id TEXT NOT NULL,
  story_id TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  send_at INTEGER NOT NULL,
  sent_at INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL DEFAULT 0,
  last_error TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_line_push_queue_due ON line_push_queue(sent_at, next_attempt_at, send_at);
CREATE INDEX IF NOT EXISTS idx_line_push_queue_device ON line_push_queue(device_id, created_at, sent_at);


-- Isolated Web Push signing key per game deployment; private material stays in D1 and is never returned by the API.
CREATE TABLE IF NOT EXISTS line_push_vapid (
  app_id TEXT PRIMARY KEY,
  private_jwk TEXT NOT NULL,
  public_key TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- A single cursor per phone, shared across stories. The subscription stays in line_push_devices.
CREATE TABLE IF NOT EXISTS line_daily_push (
  device_id TEXT PRIMARY KEY REFERENCES line_push_devices(device_id) ON DELETE CASCADE,
  config_json TEXT NOT NULL,
  next_slot INTEGER NOT NULL DEFAULT 0,
  send_at INTEGER NOT NULL DEFAULT 0,
  wake_at INTEGER NOT NULL DEFAULT 0,
  last_slot INTEGER NOT NULL DEFAULT 0,
  recent_json TEXT NOT NULL DEFAULT '[]',
  attempts INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_line_daily_due ON line_daily_push(wake_at) WHERE wake_at > 0;

-- Shared Albums in Photos. Each game uses its own player database.
CREATE TABLE IF NOT EXISTS photo_albums (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  posting INTEGER NOT NULL DEFAULT 1,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS photo_album_owner ON photo_albums(owner);
CREATE TABLE IF NOT EXISTS photo_subscribers (
  album TEXT NOT NULL REFERENCES photo_albums(id) ON DELETE CASCADE,
  player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK(status IN ('pending','member')),
  updated INTEGER NOT NULL,
  PRIMARY KEY(album,player)
);
CREATE INDEX IF NOT EXISTS photo_invites ON photo_subscribers(player,status);
CREATE TABLE IF NOT EXISTS shared_photos (
  id TEXT PRIMARY KEY,
  album TEXT NOT NULL REFERENCES photo_albums(id) ON DELETE CASCADE,
  author TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  caption TEXT NOT NULL,
  created INTEGER NOT NULL,
  thumb TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS shared_photo_order ON shared_photos(album,created);
CREATE TABLE IF NOT EXISTS shared_photo_media (
  photo TEXT PRIMARY KEY REFERENCES shared_photos(id) ON DELETE CASCADE,
  data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shared_photo_notes (
  id TEXT PRIMARY KEY,
  photo TEXT NOT NULL REFERENCES shared_photos(id) ON DELETE CASCADE,
  author TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  comment TEXT,
  created INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS shared_photo_like ON shared_photo_notes(photo,author) WHERE comment IS NULL;
CREATE INDEX IF NOT EXISTS shared_photo_comments ON shared_photo_notes(photo,created);
CREATE TABLE IF NOT EXISTS photo_characters (
  album TEXT NOT NULL REFERENCES photo_albums(id) ON DELETE CASCADE,
  character TEXT NOT NULL,
  joined INTEGER NOT NULL,
  PRIMARY KEY(album,character)
);

-- Each vote belongs to the original LINE message. Player identity is taken
-- from the authenticated social session. Retrying or changing a choice updates
-- the same ballot without adding another message to the chat.
CREATE TABLE IF NOT EXISTS line_poll_votes (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  choice INTEGER NOT NULL CHECK (choice BETWEEN 0 AND 7),
  PRIMARY KEY (message_id, player_id)
);
CREATE INDEX IF NOT EXISTS line_poll_room ON line_poll_votes(conversation_id, message_id);

-- The Web Push service sees opaque event clocks only. The local phone resolves
-- the active account and story, conversation and reminder wording on delivery.
CREATE TABLE IF NOT EXISTS line_event_clocks (
  device_id TEXT NOT NULL REFERENCES line_push_devices(device_id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  due_at INTEGER NOT NULL,
  next_at INTEGER NOT NULL,
  sent_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(device_id,event_key)
);
CREATE INDEX IF NOT EXISTS idx_line_event_due ON line_event_clocks(next_at) WHERE sent_at=0;
CREATE INDEX IF NOT EXISTS idx_line_event_expire ON line_event_clocks(due_at);

-- Curated LINE media only. No player IDs, messages, uploads or story data.
CREATE TABLE IF NOT EXISTS line_moment_library (
  digest TEXT PRIMARY KEY CHECK(length(digest)=64),
  image_b64 TEXT NOT NULL CHECK(length(image_b64) BETWEEN 4 AND 1600000)
) WITHOUT ROWID;

-- The input and the one-time encryption key never go into D1. Only a
-- completed, client-decryptable response may be stored for up to 15 minutes.
CREATE TABLE IF NOT EXISTS line_reply_jobs (
  device_id TEXT NOT NULL REFERENCES line_push_devices(device_id) ON DELETE CASCADE,
  reply_key TEXT NOT NULL,
  due_at INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('waiting','running','ready','cancelled','failed')),
  box TEXT,
  PRIMARY KEY(device_id,reply_key)
);
CREATE INDEX IF NOT EXISTS idx_line_reply_expire ON line_reply_jobs(expires);

-- A scheduled invocation owns the private key only in memory. Erase the
-- sealed model request on claim. Results expire or are cleared on receipt.
CREATE TABLE IF NOT EXISTS chapter_receivers (
  slot TEXT PRIMARY KEY, public_key BLOB NOT NULL, until_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS chapter_jobs (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, slot TEXT NOT NULL,
  state TEXT NOT NULL, packet BLOB, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS chapter_jobs_slot ON chapter_jobs(slot, state);
CREATE INDEX IF NOT EXISTS chapter_jobs_expiry ON chapter_jobs(expires);


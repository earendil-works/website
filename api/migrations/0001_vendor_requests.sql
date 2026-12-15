-- Log of every request on earendil.com/vendor (who asked for which document, and what happened).
CREATE TABLE IF NOT EXISTS vendor_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,          -- ISO 8601, UTC
  email TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  entity TEXT NOT NULL,
  document TEXT NOT NULL,
  status TEXT NOT NULL,              -- sent | send_failed | rate_limited | missing_document | honeypot
  detail TEXT,
  resend_id TEXT,
  ip TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS vendor_requests_ip ON vendor_requests (ip, created_at);
CREATE INDEX IF NOT EXISTS vendor_requests_email ON vendor_requests (email, created_at);

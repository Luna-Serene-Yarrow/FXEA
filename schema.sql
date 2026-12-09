-- FXEA 演示申请表单表结构
-- 用法：Cloudflare Dashboard -> Storage & Databases -> D1 -> 选中数据库 -> Console，
--      粘贴本文件内容执行一次即可（可重复执行，不会报错）。

CREATE TABLE IF NOT EXISTS demo_requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  company     TEXT,
  name        TEXT,
  email       TEXT,
  interest    TEXT,
  message     TEXT,
  page        TEXT,
  country     TEXT,
  user_agent  TEXT
);

CREATE INDEX IF NOT EXISTS idx_demo_requests_created_at
  ON demo_requests (created_at DESC);

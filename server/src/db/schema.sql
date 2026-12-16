-- NourishKit database schema (SQLite).
-- Every statement uses IF NOT EXISTS so it is safe to run on each start.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recipes (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT    NOT NULL UNIQUE,
  title        TEXT    NOT NULL,
  description  TEXT    NOT NULL,
  category     TEXT    NOT NULL
               CHECK (category IN ('breakfast', 'lunch', 'dinner', 'snack', 'smoothie', 'dessert')),
  emoji        TEXT    NOT NULL DEFAULT '🍽️',
  calories     INTEGER NOT NULL CHECK (calories >= 0),
  protein      INTEGER NOT NULL CHECK (protein >= 0),
  carbs        INTEGER NOT NULL CHECK (carbs >= 0),
  fat          INTEGER NOT NULL CHECK (fat >= 0),
  prep_minutes INTEGER NOT NULL CHECK (prep_minutes > 0),
  servings     INTEGER NOT NULL DEFAULT 1 CHECK (servings > 0),
  -- Ingredients and steps are only ever read together with their recipe,
  -- so they are stored as JSON text instead of extra tables.
  ingredients  TEXT    NOT NULL,
  steps        TEXT    NOT NULL,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Goals such as "high-protein" or "budget". Recipes and tags are many-to-many
-- because users filter by tag, so tags need to be queryable on their own.
CREATE TABLE IF NOT EXISTS tags (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS recipe_tags (
  recipe_id INTEGER NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  tag_id    INTEGER NOT NULL REFERENCES tags (id)    ON DELETE CASCADE,
  PRIMARY KEY (recipe_id, tag_id)
);

-- A user can favourite a recipe once: the pair is the primary key.
CREATE TABLE IF NOT EXISTS favourites (
  user_id    INTEGER NOT NULL REFERENCES users   (id) ON DELETE CASCADE,
  recipe_id  INTEGER NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_recipes_category    ON recipes (category);
CREATE INDEX IF NOT EXISTS idx_recipes_calories    ON recipes (calories);
CREATE INDEX IF NOT EXISTS idx_recipe_tags_tag     ON recipe_tags (tag_id);
CREATE INDEX IF NOT EXISTS idx_favourites_recipe   ON favourites (recipe_id);

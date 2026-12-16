import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const DATA_FILES = [
  'recipes-breakfast-snacks.json',
  'recipes-lunch-dinner.json',
  'recipes-smoothies-desserts.json',
];

function loadRecipes() {
  return DATA_FILES.flatMap((file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8')));
}

/**
 * Loads the recipes from the JSON files into the database.
 * Recipes are matched by slug, so running it again updates them in place and
 * keeps users' favourites. Pass { reset: true } to wipe all recipes first.
 */
export function seedDatabase(db, { reset = false } = {}) {
  const recipes = loadRecipes();

  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
  const tagId = db.prepare('SELECT id FROM tags WHERE name = ?');
  const upsertRecipe = db.prepare(`
    INSERT INTO recipes
      (slug, title, description, category, emoji, calories, protein, carbs, fat,
       prep_minutes, servings, ingredients, steps)
    VALUES
      (@slug, @title, @description, @category, @emoji, @calories, @protein, @carbs, @fat,
       @prepMinutes, @servings, @ingredients, @steps)
    ON CONFLICT (slug) DO UPDATE SET
      title = excluded.title, description = excluded.description, category = excluded.category,
      emoji = excluded.emoji, calories = excluded.calories, protein = excluded.protein,
      carbs = excluded.carbs, fat = excluded.fat, prep_minutes = excluded.prep_minutes,
      servings = excluded.servings, ingredients = excluded.ingredients, steps = excluded.steps`);
  const recipeId = db.prepare('SELECT id FROM recipes WHERE slug = ?');
  const clearTags = db.prepare('DELETE FROM recipe_tags WHERE recipe_id = ?');
  const linkTag = db.prepare('INSERT INTO recipe_tags (recipe_id, tag_id) VALUES (?, ?)');

  // A transaction makes the whole seed all-or-nothing and much faster.
  const run = db.transaction(() => {
    if (reset) db.exec('DELETE FROM recipes; DELETE FROM tags;');

    for (const recipe of recipes) {
      upsertRecipe.run({
        ...recipe,
        ingredients: JSON.stringify(recipe.ingredients),
        steps: JSON.stringify(recipe.steps),
      });
      const { id } = recipeId.get(recipe.slug);
      clearTags.run(id);
      for (const tag of recipe.tags) {
        insertTag.run(tag);
        linkTag.run(id, tagId.get(tag).id);
      }
    }
    // Remove tags that no recipe uses any more.
    db.exec('DELETE FROM tags WHERE id NOT IN (SELECT tag_id FROM recipe_tags)');
  });
  run();

  return { recipes: recipes.length };
}

// Run directly with `npm run seed` (add `-- --reset` to wipe recipes first).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loadConfig } = await import('../config.js');
  const { openDatabase } = await import('./index.js');
  const config = loadConfig();
  const db = openDatabase(config.dbPath);
  const result = seedDatabase(db, { reset: process.argv.includes('--reset') });
  console.log(`Seeded ${result.recipes} recipes into ${config.dbPath}`);
  db.close();
}

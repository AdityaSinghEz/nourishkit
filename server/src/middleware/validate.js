import { badRequest } from '../utils/http.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const CATEGORIES = ['breakfast', 'lunch', 'dinner', 'snack', 'smoothie', 'dessert'];
export const SORTS = ['newest', 'protein', 'calories', 'prep', 'title'];

function fail(errors) {
  throw badRequest('Please fix the highlighted fields', errors);
}

/** Validates the register form and returns trimmed, normalised values. */
export function parseRegistration(body = {}) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 50) errors.name = 'Name must be 2 to 50 characters';
  if (!EMAIL_PATTERN.test(email) || email.length > 254) errors.email = 'Enter a valid email address';
  if (password.length < 8 || password.length > 72) {
    errors.password = 'Password must be 8 to 72 characters';
  }

  if (Object.keys(errors).length) fail(errors);
  return { name, email, password };
}

/** Validates the login form. */
export function parseLogin(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const errors = {};
  if (!email) errors.email = 'Email is required';
  if (!password) errors.password = 'Password is required';
  if (Object.keys(errors).length) fail(errors);
  return { email, password };
}

/** Reads a positive integer from a query value, or returns undefined if missing. */
function optionalInt(value, field, errors, { min = 0, max = 100000 } = {}) {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    errors[field] = `${field} must be a whole number between ${min} and ${max}`;
    return undefined;
  }
  return number;
}

function toList(value) {
  if (value === undefined) return [];
  const raw = Array.isArray(value) ? value : [value];
  return raw
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Turns the query string of GET /api/recipes into safe filter values. */
export function parseRecipeQuery(query = {}) {
  const errors = {};

  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 80) : '';
  const category = typeof query.category === 'string' && query.category ? query.category : undefined;
  if (category && !CATEGORIES.includes(category)) {
    errors.category = `category must be one of: ${CATEGORIES.join(', ')}`;
  }

  const sort = typeof query.sort === 'string' && query.sort ? query.sort : 'newest';
  if (!SORTS.includes(sort)) errors.sort = `sort must be one of: ${SORTS.join(', ')}`;

  const tags = toList(query.tag ?? query.tags).slice(0, 9);
  const idList = toList(query.ids).slice(0, 100);
  const ids = idList.map(Number);
  if (ids.some((id) => !Number.isInteger(id) || id < 1)) errors.ids = 'ids must be whole numbers';

  const maxCalories = optionalInt(query.maxCalories, 'maxCalories', errors, { min: 1, max: 5000 });
  const minProtein = optionalInt(query.minProtein, 'minProtein', errors, { min: 0, max: 500 });
  const maxPrep = optionalInt(query.maxPrep, 'maxPrep', errors, { min: 1, max: 1440 });
  const limit = optionalInt(query.limit, 'limit', errors, { min: 1, max: 50 }) ?? 12;
  const page = optionalInt(query.page, 'page', errors, { min: 1, max: 10000 }) ?? 1;

  if (Object.keys(errors).length) fail(errors);

  return {
    q,
    category,
    sort,
    tags,
    ids: idList.length ? ids : undefined,
    maxCalories,
    minProtein,
    maxPrep,
    limit,
    page,
    offset: (page - 1) * limit,
  };
}

/** Parses a recipe id from a URL parameter. */
export function parseId(value, label = 'id') {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw badRequest(`${label} must be a positive whole number`);
  return id;
}

/** Validates the body of POST /api/favourites/sync. */
export function parseSyncBody(body = {}) {
  if (!Array.isArray(body.recipeIds)) throw badRequest('recipeIds must be an array');
  const ids = body.recipeIds.map(Number);
  if (ids.length > 200 || ids.some((id) => !Number.isInteger(id) || id < 1)) {
    throw badRequest('recipeIds must be up to 200 positive whole numbers');
  }
  return [...new Set(ids)];
}

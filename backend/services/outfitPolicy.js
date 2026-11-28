const categoryOf = item => item.category === "tops" ? "shirts" : item.category;

function conditions(weather) {
  const current = weather?.current || {};
  const temp = Number.isFinite(current.apparent_temperature)
    ? current.apparent_temperature : current.temperature_2m;
  const cold = Number.isFinite(temp) && temp < 16;
  const layer = cold || current.wind_speed_10m >= 8 || current.precipitation > 0;
  return { temp, required: ["shirts", "pants", "shoes", ...(layer ? ["jackets"] : [])] };
}

// closet must be the authenticated user's query result. Never trust provider objects.
function validate(ids, closet, required) {
  if (!Array.isArray(ids) || ids.length > 4) return null;
  const owned = new Map(closet.map(item => [String(item.id), item]));
  const categories = new Set();
  const items = [];
  for (const id of ids) {
    const item = owned.get(String(id));
    if (!item || !["string", "number"].includes(typeof id)) return null;
    const category = categoryOf(item);
    if (categories.has(category)) return null;
    categories.add(category);
    items.push(item);
  }
  const missingCategories = required.filter(category => !categories.has(category));
  if (missingCategories.some(category => closet.some(item => categoryOf(item) === category))) return null;
  if (!items.length && closet.length) return null;
  return { items, missingCategories, complete: !missingCategories.length };
}
module.exports = { categoryOf, conditions, validate };

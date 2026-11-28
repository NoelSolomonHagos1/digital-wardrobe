const options = require("../../shared/wardrobe.json");
function metadata(body = {}) {
  if (!body || typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 160) return null;
  const values = [body.name.trim()];
  for (const field of ["category", "color", "season", "style", "material"]) {
    const value = field === "category" && body[field] === "tops" ? "shirts" : body[field];
    if (field !== "category" && (value == null || value === "")) values.push(null);
    else if (options[field].includes(value)) values.push(value);
    else return null;
  }
  return values;
}
async function updateOwned(pool, id, owner, values) {
  const result = await pool.query(
    "UPDATE clothes SET name=$1, category=$2, color=$3, season=$4, style=$5, material=$6 WHERE id=$7 AND user_id=$8 RETURNING id,name,category,color,season,style,material,image_url,created_at",
    [...values, id, owner]);
  return result.rows[0];
}
module.exports = {metadata, updateOwned};

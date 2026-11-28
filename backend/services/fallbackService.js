const { categoryOf, validate } = require("./outfitPolicy");

function score(item, temp, style) {
  const season = item.season?.toLowerCase();
  const preferred = !Number.isFinite(temp) ? [] : temp < 10 ? ["winter"]
    : temp >= 20 ? ["summer"] : ["spring", "autumn"];
  return (preferred.includes(season) ? 2 : 0) + (style && item.style === style ? 1 : 0);
}

module.exports = function fallback(closet, { required, temp, previousIds = [] }) {
  const stable = [...closet].sort((a, b) => String(a.id).localeCompare(String(b.id), "en", { numeric: true }));
  const selected = [];
  for (const category of required) {
    const style = selected.find(item => item.style)?.style;
    const candidates = stable.filter(item => categoryOf(item) === category);
    candidates.sort((a, b) => score(b, temp, style) - score(a, temp, style));
    if (candidates.length) selected.push(candidates[0]);
  }
  if (!selected.length && stable.length) selected.push(stable[0]);
  const prior = new Set(previousIds.map(String));
  if (prior.size === selected.length && selected.every(item => prior.has(String(item.id)))) {
    for (const [index, item] of selected.entries()) {
      const alternatives = stable.filter(other => categoryOf(other) === categoryOf(item) && !prior.has(String(other.id)));
      const style = selected.find(other => other !== item && other.style)?.style;
      alternatives.sort((a,b) => score(b,temp,style) - score(a,temp,style));
      if (alternatives.length) { selected[index] = alternatives[0]; break; }
    }
  }
  return validate(selected.map(item => item.id), closet, required);
};

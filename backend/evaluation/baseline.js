function makeClosetFallback(weather, clothes) {
  if (clothes.length === 0) {
    return {
      title: "Start with your closet",
      reason: "Add a few clothes to your wardrobe and Drobe can suggest a look for Espoo's weather.",
      items: [],
      source: "closet-fallback",
    };
  }

  const temperature = weather?.current?.apparent_temperature ?? weather?.current?.temperature_2m;
  const orderedCategories = [];
  if (temperature !== undefined && temperature < 16) orderedCategories.push("jackets");
  orderedCategories.push("shirts", "tops", "pants", "shoes");
  if (temperature !== undefined && temperature >= 16) orderedCategories.push("jackets");

  const chosen = [];
  for (const category of orderedCategories) {
    const item = clothes.find((entry) =>
      entry.category === category && !chosen.some((selected) => selected.id === entry.id)
    );
    if (item) chosen.push(item);
    if (chosen.length >= 3) break;
  }
  if (chosen.length === 0) chosen.push(...clothes.slice(0, 3));

  return {
    title: "A look from your closet",
    reason: temperature === undefined
      ? "A few pieces from your wardrobe to get you started."
      : `Chosen from your closet for ${weather.current.condition.toLowerCase()} and a feels-like temperature of ${Math.round(temperature)}°C in Espoo.`,
    items: chosen,
    source: "closet-fallback",
  };
}
module.exports = makeClosetFallback;

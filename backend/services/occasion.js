const {categoryOf} = require("./outfitPolicy");
const preferred = {Everyday: [], University: ["Casual","Streetwear"], Work: ["Formal","Casual"],
  "Formal event": ["Formal"], Sports: ["Sporty"]};

function occasionCloset(clothes, occasion) {
  const matching = clothes.filter(item => preferred[occasion].includes(item.style));
  const covered = new Set(matching.map(categoryOf));
  return clothes.filter(item => !covered.has(categoryOf(item)) || matching.includes(item));
}
module.exports = {preferred, occasionCloset};

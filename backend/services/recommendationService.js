const { preferred, occasionCloset } = require("./occasion");
const requestGemini = require("./geminiService");
const fallback = require("./fallbackService");
const { conditions, validate } = require("./outfitPolicy");

async function recommendFromCloset(weather, clothes, options = {}) {
  const { env = process.env, provider = requestGemini } = options;
  const { occasion = "Everyday", previousIds = [] } = options;
  clothes = occasionCloset(clothes, occasion);
  const apiKey = env.GOOGLE_API_KEY || env.GEMINI_API_KEY;
  const policy = conditions(weather);
  let fallbackReason = !clothes.length ? "empty-wardrobe" : !Number.isFinite(policy.temp)
    ? "missing-weather" : !apiKey ? "missing-key" : null;
  let selection;
  if (!fallbackReason) {
    try {
      const result = await provider({ weather, clothes, occasion, previousIds, required: policy.required,
        model: env.GEMINI_MODEL || "gemini-3.5-flash", apiKey });
      selection = validate(result?.clothesIds, clothes, policy.required);
      if (selection && previousIds.length === selection.items.length &&
          selection.items.every(item => previousIds.map(String).includes(String(item.id)))) selection = null;
      if (!selection) fallbackReason = "unsuitable-selection";
    } catch (error) {
      fallbackReason = error instanceof SyntaxError ? "invalid-response"
        : error.code === "ECONNABORTED" ? "provider-timeout"
        : error.response?.status === 404 ? "model-unavailable" : "provider-unavailable";
    }
  }
  if (!selection) selection = fallback(clothes, {...policy, previousIds});
  const names = selection.items.map(item => item.name).join(", ");
  const unmatched = selection.items.filter(item => preferred[occasion].length && !preferred[occasion].includes(item.style));
  const reason = [unmatched.length && `No preferred style tag for ${occasion} in: ${unmatched.map(item => item.category).join(", ")}.`, names && `Selected: ${names}.`, !selection.complete &&
    `Missing from your closet: ${selection.missingCategories.join(", ")}.`].filter(Boolean).join(" ");
  return { ...selection, reason, fallbackReason, source: fallbackReason ? "closet-fallback" : "gemini",
    title: selection.complete ? "A complete outfit from your closet" : "Partial outfit from your closet" };
}

module.exports = { recommendFromCloset };

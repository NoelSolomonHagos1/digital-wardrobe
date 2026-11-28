const axios = require("axios");

module.exports = async function requestGemini({weather, clothes, required, occasion, previousIds, apiKey, model}) {
  const closetForPrompt = clothes.map(({ id, name, category, color, season, style, material }) => ({
    id,
    name,
    category: category === "tops" ? "shirts" : category,
    color,
    season,
    style, material: material ?? null,
  }));
  const prompt = `You are Drobe, a practical menswear outfit stylist. Occasion: ${occasion}. Prefer a different suitable outfit from IDs ${JSON.stringify(previousIds)}. Do not infer warmth or waterproofing from material alone. Use only the clothing items listed in the user's closet. Select one item from every available required category in ${JSON.stringify(required)}. Recommend one wearable outfit for the current weather in Espoo, Finland. Prefer a shirt and trousers when available; add a jacket when it is cold or windy, and account for rain or snow. Do not invent garments or claim an item has a feature not listed. Return a short title, one concise reason, and one to four item IDs from the closet as strings. Do not duplicate IDs.\n\nCurrent Espoo weather: ${JSON.stringify(weather?.current || { condition: "not currently available" })}\nCloset items: ${JSON.stringify(closetForPrompt)}`;

  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            reason: { type: "STRING" },
            clothesIds: { type: "ARRAY", items: { type: "STRING" } },
          },
          required: ["title", "reason", "clothesIds"],
        },
        temperature: 0.4,
      },
    },
    { headers: { "x-goog-api-key": apiKey }, timeout: 25000 }
  );

  const outputText = response.data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("");
  return JSON.parse(outputText);
}

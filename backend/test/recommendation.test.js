const test = require("node:test");
const assert = require("node:assert/strict");
const { recommendFromCloset } = require("../services/recommendationService");
const axios = require("axios");
const closet = ["tops","pants","shoes","jackets","shirts"].map((category,i) =>
  ({id:String(i+1), name:category, category}));
const warm = { current:{temperature_2m:22} };
const cold = { current:{temperature_2m:18, apparent_temperature:9} };
const run = (weather, items, ids) => recommendFromCloset(weather,items,{
  env:{GEMINI_API_KEY:"mock"}, provider:async () => ({clothesIds:ids})
});
test("warm complete Gemini outfit accepts legacy tops",async () => {
  const r = await run(warm,closet,["1","2","3"]);
  assert.equal(r.source,"gemini"); assert.equal(r.complete,true);
});
test("cold fallback keeps shoes and adds jacket without a key",async () => {
  const r = await recommendFromCloset(cold,closet,{env:{}});
  assert.equal(r.fallbackReason,"missing-key"); assert.equal(r.complete,true);
  assert.deepEqual(r.items.map(i=>i.id),["1","2","3","4"]);
});
for (const [label,ids] of Object.entries({
  duplicate:["1","2","3","1"], nonexistent:["1","2","3","999"],
  foreign:["1","2","3","20"], twoShirts:["1","2","3","5"], incomplete:["3"]
})) test(label+" selection replaced",async () => {
  const r = await run(warm,closet,ids);
  assert.equal(r.fallbackReason,"unsuitable-selection");
  assert.deepEqual(r.items.map(i=>i.id),["1","2","3"]);
});
test("partial wardrobe explains unavailable slots",async () => {
  const r = await run(cold,closet.slice(0,1),["1"]);
  assert.equal(r.complete,false); assert.deepEqual(r.missingCategories,["pants","shoes","jackets"]);
});
test("empty closet",async () => {
  const r = await run(warm,[],[]); assert.equal(r.fallbackReason,"empty-wardrobe"); assert.deepEqual(r.items,[]);
});
test("missing weather",async () => {
  assert.equal((await run(null,closet,[])).fallbackReason,"missing-weather");
});
for (const reason of ["provider-timeout","invalid-response","model-unavailable"]) test(reason,async t => {
  t.mock.method(axios,"post",async url => {
    assert.match(url,/mock-model:generateContent$/);
    if (reason==="invalid-response") return {data:{candidates:[{content:{parts:[{text:"bad json"}]}}]}};
    throw Object.assign(new Error(),reason==="provider-timeout"?{code:"ECONNABORTED"}:{response:{status:404}});
  });
  const r = await recommendFromCloset(warm,closet,{env:{GOOGLE_API_KEY:"mock",GEMINI_MODEL:"mock-model"}});
  assert.equal(r.fallbackReason,reason); assert.equal(r.complete,true);
});
test("rain or strong wind requests a layer and scoring prefers season then style", async () => {
  const items = [
    {...closet[0], season:"Winter"}, {...closet[4], season:"Summer", style:"Casual"},
    closet[1], {...closet[1], id:"6", style:"Casual"}, closet[2], closet[3]
  ];
  for (const extra of [{precipitation:1}, {wind_speed_10m:8}]) {
    const r = await recommendFromCloset({current:{temperature_2m:22,...extra}},items,{env:{}});
    assert.deepEqual(r.items.map(i=>i.id),["5","6","3","4"]);
  }
});

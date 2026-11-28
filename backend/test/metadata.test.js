const test = require("node:test");
const assert = require("node:assert/strict");
const {DatabaseSync} = require("node:sqlite");
const {metadata,updateOwned} = require("../services/clothing");
const {recommendFromCloset} = require("../services/recommendationService");
const shirt = {id:"1",name:"Shirt",category:"shirts",style:"Sporty"};
const formal = {...shirt,id:"2",style:"Formal"};
const run = (occasion, clothes, previousIds=[]) => recommendFromCloset(null,clothes,{occasion,previousIds,env:{}});
test("optional and validated material", () => {
  assert.equal(metadata(shirt).at(-1),null);
  assert.equal(metadata({...shirt,material:"Cotton"}).at(-1),"Cotton");
  assert.equal(metadata({...shirt,material:"invalid"}),null);
});
test("update SQL isolates owners and preserves image",async () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE clothes(id INTEGER,user_id INTEGER,name,category,color,season,style,material,image_url,created_at); INSERT INTO clothes(id,user_id,name,image_url) VALUES(1,10,'Old','photo')");
    const pool = {query:(sql,values)=>({rows:db.prepare(sql.replace(/\$\d+/g,"?")).all(...values)})};
    assert.equal(await updateOwned(pool,1,20,metadata(formal)),undefined);
    assert.equal(db.prepare("SELECT name FROM clothes").get().name,"Old");
    const row = await updateOwned(pool,1,10,metadata(formal));
    assert.equal(row.name,"Shirt"); assert.equal(row.image_url,"photo");
  } finally {db.close();}
});
for (const [occasion,id] of [["Formal event","2"],["Sports","1"],["Everyday","1"]]) {
  test(occasion,async()=> assert.equal((await run(occasion,[shirt,formal])).items[0].id,id));
}
test("unmatched styles are explained",async()=>assert.match((await run("Formal event",[shirt])).reason,/No preferred style/));
test("regeneration varies when suitable and repeats when necessary",async()=>{
  assert.equal((await run("Everyday",[shirt,formal],["1"])).items[0].id,"2");
  assert.equal((await run("Sports",[shirt,formal],["1"])).items[0].id,"1");
});

require("dotenv").config();
const bcrypt = require("bcrypt");
const {createPool} = require("./db");
const collections = [
  ["Campus", "Casual", "Blue", "Spring", "Cotton"],
  ["City", "Formal", "Black", "Autumn", "Wool"],
  ["Track", "Sporty", "Green", "Summer", "Polyester"],
  ["Winter", "Casual", "Brown", "Winter", "Fleece"],
  ["Studio", "Streetwear", "Grey", "Spring", "Denim"]
];
const pieces = [["shirts","shirt"],["pants","trousers"],["shoes","shoes"],["jackets","jacket"]];
async function seed() {
  const email = process.env.DEMO_EMAIL?.trim();
  const password = process.env.DEMO_PASSWORD;
  if (!email || !email.includes("@") || !password || password.length < 12)
    throw new Error("Set DEMO_EMAIL and a unique DEMO_PASSWORD of at least 12 characters.");
  const pool = createPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))",["drobe-demo:"+email]);
    let user = (await client.query("SELECT * FROM users WHERE email=$1",[email])).rows[0];
    if (user && (user.name !== "Drobe Demo" || !await bcrypt.compare(password,user.password_hash)))
      throw new Error("Email already in use. Choose a dedicated demo address.");
    if (!user) user = (await client.query("INSERT INTO users(name,email,password_hash) VALUES('Drobe Demo',$1,$2) RETURNING id",[email,await bcrypt.hash(password,10)])).rows[0];
    for (const [collection, style, color, season, fabric] of collections) {
      const ids = [];
      for (const [category,label] of pieces) {
        const name = collection+" "+label;
        const existing = await client.query("SELECT id FROM clothes WHERE user_id=$1 AND name=$2 ORDER BY id LIMIT 1",[user.id,name]);
        const item = existing.rows[0] || (await client.query(
          "INSERT INTO clothes(user_id,name,category,color,season,style,material,image_url) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
          [user.id,name,category,color,season,style,category==="shoes"?"Other":fabric,"/demo/"+category+"-"+color+".svg"])).rows[0];
        ids.push(item.id);
      }
      const name = collection+" look";
      const existing = await client.query("SELECT id FROM outfits WHERE user_id=$1 AND name=$2",[user.id,name]);
      if (!existing.rowCount) {
        const {rows} = await client.query("INSERT INTO outfits(user_id,name) VALUES($1,$2) RETURNING id",[user.id,name]);
        for (const id of ids) await client.query("INSERT INTO outfit_clothes VALUES($1,$2)",[rows[0].id,id]);
      }
    }
    await client.query("COMMIT");
    console.log("Demo wardrobe ready.");
  } catch (e) { await client.query("ROLLBACK"); throw e; }
  finally { client.release(); await pool.end(); }
}
seed().catch(e=>{console.error(e.message); process.exitCode=1;});

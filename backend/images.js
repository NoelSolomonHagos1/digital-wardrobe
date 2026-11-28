const jwt = require("jsonwebtoken");
const {createHmac} = require("node:crypto");
function key() {return createHmac("sha256",process.env.JWT_SECRET).update("drobe-image-v1").digest();}
function reference(item, owner) {
  if (item.image_url !== "@stored") return;
  const ticket = jwt.sign({id:String(item.id),owner},key(),{expiresIn:"1h"});
  item.image_url = "/api/images/" + ticket;
}
function imageHandler(pool) {
  return async (req,res) => {
    let claims;
    try { claims=jwt.verify(req.params.ticket,key(),{algorithms:["HS256"]}); }
    catch { return res.sendStatus(403); }
    const {rows}=await pool.query("SELECT image_url FROM clothes WHERE id=$1 AND user_id=$2",[claims.id,claims.owner]);
    const match=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(rows[0]?.image_url || "");
    if (!match) return res.sendStatus(404);
    res.set("Cache-Control","private, max-age=300").type("image/"+match[1]).send(Buffer.from(match[2],"base64"));
  };
}
module.exports={reference,imageHandler};

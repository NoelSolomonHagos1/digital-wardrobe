const {Pool} = require("pg");
function createPool(env = process.env) {
  if (!env.DATABASE_URL) {
    if (env.VERCEL) throw new Error("DATABASE_URL is required");
    return new Pool({host:env.DB_HOST, port:env.DB_PORT, database:env.DB_NAME,
      user:env.DB_USER, password:env.DB_PASSWORD});
  }
  const url = new URL(env.DATABASE_URL);
  for (const key of [...url.searchParams.keys()]) {
    if (/^ssl|^uselibpqcompat$/i.test(key)) url.searchParams.delete(key);
  }
  return new Pool({connectionString:url.href, max:2, idleTimeoutMillis:10000,
    connectionTimeoutMillis:5000, allowExitOnIdle:true,
    ssl:{rejectUnauthorized:true, ca:env.DATABASE_CA_CERT?.replace(/\\n/g,"\n")}});
}
module.exports = {createPool};

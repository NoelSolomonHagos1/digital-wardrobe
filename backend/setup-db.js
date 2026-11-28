const { readFile } = require("node:fs/promises");
const path = require("node:path");
const {createPool} = require("./db");
require("dotenv").config();

async function setupDatabase() {
  const pool = createPool();

  try {
    const schema = await readFile(process.env.DATABASE_URL ? path.join(__dirname,"../SUPABASE_SETUP.sql") : path.join(__dirname, "schema.sql"), "utf8");
    await pool.query(schema);
    console.log("Database tables are ready.");
  } finally {
    await pool.end();
  }
}

setupDatabase().catch((error) => {
  console.error("Could not set up the database:", error.message);
  process.exitCode = 1;
});

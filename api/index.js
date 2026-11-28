const app = require("../backend");
module.exports = (req, res) => {
  const url = new URL(req.url, "http://internal");
  // Some runtimes preserve the original pathname after a rewrite.
  if (url.pathname === "/api/index" || url.pathname === "/api") {
    const route = url.searchParams.get("route") || "";
    url.searchParams.delete("route");
    req.url = "/api/" + route + url.search;
  }
  return app(req, res);
};

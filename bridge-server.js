const http = require("http");

let latestAction = null;

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "POST" && req.url === "/ujala-action") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      let parsed = null;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch (_) {
        parsed = { raw };
      }
      if (parsed && typeof parsed === "object" && parsed.cmd) {
        latestAction = {
          id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
          payload: parsed
        };
        console.log("BRIDGE_POST:", JSON.stringify(latestAction));
      } else {
        console.log("BRIDGE_EMPTY_OR_INVALID:", raw);
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"ok":true}');
    });
    return;
  }

  if (req.method === "GET" && req.url === "/ujala-action/latest") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ action: latestAction }));
    return;
  }

  if (req.method === "POST" && req.url === "/ujala-action/ack") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (latestAction && data.id === latestAction.id) {
          console.log("BRIDGE_ACK:", latestAction.id);
          latestAction = null;
        }
      } catch (_) {
        console.log("BRIDGE_ACK_INVALID");
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"ok":true}');
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(4789, "127.0.0.1", () => {
  console.log("UJALA_BRIDGE_LISTENING on http://127.0.0.1:4789");
});

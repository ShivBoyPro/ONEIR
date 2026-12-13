import https from "node:https";
import http from "node:http";
import fs from "node:fs";
import { timingSafeEqual } from "node:crypto";
const read = (name) =>
  fs.readFileSync(new URL("../../work/phone-access/" + name, import.meta.url));
const { address, port, password } = JSON.parse(read("config.json"));
const host = address + ":" + port;
const auth = Buffer.from(
  "Basic " + Buffer.from("oneir:" + password).toString("base64"),
);
https
  .createServer(
    {
      cert: read("server.pem"),
      key: read("server.key"),
      minVersion: "TLSv1.2",
    },
    (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      if (
        req.headers.host !== host ||
        !req.socket.remoteAddress.startsWith("10.0.0.") ||
        !/^\/[\w.-]*$/.test(req.url) ||
        !["GET", "POST"].includes(req.method) ||
        req.headers["sec-fetch-site"] === "cross-site" ||
        (req.method === "POST" &&
          (req.headers.origin !== "https://" + host ||
            req.headers["content-type"] !== "application/json"))
      ) {
        res.writeHead(403);
        return res.end();
      }
      const got = Buffer.from(req.headers.authorization || "");
      if (got.length !== auth.length || !timingSafeEqual(got, auth)) {
        res.writeHead(401, { "WWW-Authenticate": 'Basic realm="ONEIR"' });
        return res.end();
      }
      const upstream = http.request(
        {
          hostname: "127.0.0.1",
          port: 4731,
          path: req.url,
          method: req.method,
          headers: {
            origin: "http://127.0.0.1:4731",
            "content-type": "application/json",
          },
        },
        (r) => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      upstream.on("error", () => {
        res.writeHead(503);
        res.end("Start ONEIR on the Mac.");
      });
      req.pipe(upstream);
    },
  )
  .listen(port, address, () => console.log("ONEIR Wi-Fi https://" + host));

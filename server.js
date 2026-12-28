import http from "node:http";
import fs from "node:fs";
import nodePath from "node:path";
import {request} from "./api/index.js";
import { skip, roster, attack, execute, plan } from "./engine.js";
const rootDir = import.meta.dirname;
const PORT = Number(process.env.PORT) || 4317;
const HOST = process.env.HOST || "0.0.0.0";
const files = {
  "/team.js":"public/team.js",
  "/inference.js":"public/inference.js",
  "/markdown.js":
    "node_modules/markdown-it/dist/browser/markdown-it.umd.min.js",
  "/agents.js": "public/agents.js",
  "/": "public/welcome.html",
  "/welcome.js":"public/welcome.js",
  "/welcome.css":"public/welcome.css",
  "/workspace":"public/index.html",
  "/crystal.js":"public/crystal.js",
  "/ogl.js":"public/ogl.js",
  "/style.css": "public/style.css",
  "/ui.js": "public/ui.js",
  "/scene.js": "public/scene.js",
  "/three.js": "node_modules/three/build/three.module.js",
  "/three.core.js": "node_modules/three/build/three.core.js",
  "/icons.js": "node_modules/lucide/dist/umd/lucide.min.js",
  "/font.woff2":
    "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
};
let active, controller;
const history = [];
export default async function handler(req, res) {
  const urlObj = new URL(req.url, "http://localhost");
  const rawPath = urlObj.searchParams.get("__path") || urlObj.pathname;
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;
  if (path === "/health" || path === "/healthz" || path === "/ping") {
    res.setHeader("Content-Type", "application/json");
    if (req.method === "HEAD") return res.end();
    return res.end(JSON.stringify({ ok: true }));
  }
  if (path === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }
  if (Object.hasOwn(files, path)) {
    res.setHeader(
      "Content-Type",
      path.endsWith("js")
        ? "text/javascript"
        : path.endsWith("css")
          ? "text/css"
          : path.endsWith("woff2")
            ? "font/woff2"
            : "text/html; charset=utf-8",
    );
    if (req.method === "HEAD") return res.end();
    const rel = files[path];
    const target = [
      nodePath.join(rootDir, rel),
      nodePath.join(process.cwd(), rel),
    ].find((p) => fs.existsSync(p));
    if (!target) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const stream = fs.createReadStream(target);
    stream.on("error", () => {
      if (!res.headersSent) res.writeHead(404);
      res.end("Not found");
    });
    return stream.pipe(res);
  }
  res.setHeader("Content-Type", "application/json");
  try {
    if (
      req.method !== "POST" ||
      !req.headers["content-type"]?.includes("application/json")
    )
      throw Error("Unknown route");
    let body;
    if (req.body !== undefined) {
      body =
        typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
    } else {
      let data = "";
      for await (const chunk of req) {
        data += chunk;
        if (data.length > 30000) throw Error("Task too long");
      }
      body = JSON.parse(data || "{}");
    }
    const { task, i, id } = body;
      let report;
      if(path==="/api/index") return res.end(JSON.stringify(await request(body)));
      if(path==="/skip"){
        if(!active||active.job!==id) throw Error("Task already closed");
        skip(active,body.agent);
      } else if (path === "/start") {
        if (active) throw Error("A mission is running");
        active = plan(task);
        const run = active;
        history.unshift(run);
        history.splice(30);
        controller = new AbortController();
        execute(run, controller.signal)
          .catch((e) => {
            if (run.status === "Stopped") return;
            run.status = "Failed";
            run.phase =
              e.message === "fetch failed"
                ? "Start Ollama locally, then retry."
                : e.message;
          })
          .finally(() => {
            if (active === run) active = null;
          });
      } else if (path === "/attack") report = attack(i);
      else if (path === "/stop") {
        if (!active || active.job !== id) throw Error("Task already closed");
        active.status = "Stopped";
        active.phase = "Stopped by you";
        for (const l of active.log)
          if (l.status !== "Done") l.status = "Cancelled";
        controller.abort();
        active = null;
      } else if (path !== "/state") throw Error("Unknown route");
      res.end(JSON.stringify({ roster, history, active, report }));
  } catch (e) {
    res.writeHead(400);
    res.end(JSON.stringify({ error: e.message }));
  }
}

if (!process.env.VERCEL) {
  http.createServer(handler).listen(PORT, HOST, () => {
    console.log(`Crew listening on http://${HOST}:${PORT}`);
  });
}

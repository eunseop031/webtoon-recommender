import { readFile, rename, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage } from "node:http";
import { join } from "node:path";
import {
  catalogSchema, GENRES, MOODS, PACES, STYLES, type Webtoon,
} from "../../src/lib/catalog/schema";
import { applyEdit } from "./update";

const PORT = 4100;
const HOST = `127.0.0.1:${PORT}`;
const DATA = join("data", "webtoons.json");

const load = async (): Promise<Webtoon[]> => catalogSchema.parse(JSON.parse(await readFile(DATA, "utf8")));

async function save(all: Webtoon[]) {
  await writeFile(`${DATA}.tmp`, JSON.stringify(all, null, 2) + "\n", "utf8");
  await rename(`${DATA}.tmp`, DATA);
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

// 저장 요청이 겹쳐도 한 번에 하나씩 처리한다.
let queue: Promise<unknown> = Promise.resolve();

const server = createServer(async (req, res) => {
  const send = (status: number, type: string, body: string | Buffer) => {
    res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
    res.end(body);
  };
  const json = (status: number, body: unknown) =>
    send(status, "application/json; charset=utf-8", JSON.stringify(body));

  try {
    const origin = req.headers.origin;
    if (req.headers.host !== HOST || (origin && origin !== `http://${HOST}`)) {
      return json(403, { error: "허용되지 않은 접근입니다" });
    }
    const path = new URL(req.url ?? "/", `http://${HOST}`).pathname;

    if (req.method === "GET" && path === "/") {
      return send(200, "text/html; charset=utf-8", await readFile(join("tools", "classify", "index.html")));
    }
    if (req.method === "GET" && path === "/data") {
      return json(200, { webtoons: await load(), styles: STYLES, genres: GENRES, moods: MOODS, paces: PACES });
    }
    const style = STYLES.find((s) => path === `/styles/${s.id}.webp`);
    if (req.method === "GET" && style) {
      const file = await readFile(join("public", "styles", `${style.id}.webp`)).catch(() => null);
      return file ? send(200, "image/webp", file) : json(404, { error: "그림이 없습니다" });
    }
    const id = path.match(/^\/webtoons\/([a-z0-9-]+)$/)?.[1];
    if (req.method === "PATCH" && id) {
      const patch = (await readJson(req)) as Partial<Webtoon>;
      const work = queue.then(async () => {
        const next = applyEdit(await load(), id, patch);
        await save(next);
        return next.find((w) => w.id === id);
      });
      queue = work.catch(() => {});
      try {
        return json(200, await work);
      } catch (e) {
        return json(400, { error: e instanceof Error ? e.message : "저장하지 못했습니다" });
      }
    }
    json(404, { error: "없는 주소입니다" });
  } catch (e) {
    console.error(e);
    json(500, { error: e instanceof Error ? e.message : "오류가 났습니다" });
  }
});

server.listen(PORT, "127.0.0.1", () => console.log(`분류 도구: http://${HOST}`));

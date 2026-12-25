// bun bench/serve.mjs, then open http://localhost:4100/?view=slice
import { mkdir } from "node:fs/promises";
import bench from "./index.html";

const folder = new URL("../public/cakes/", import.meta.url).pathname;
await mkdir(folder, { recursive: true });
const server = Bun.serve({
  port: Number(process.env.PORT ?? 4100),
  hostname: "localhost",
  routes: {
    "/": bench,
    "/save/:flavour": {
      async POST(request) {
        const { flavour } = request.params;
        if (!/^[a-z-]+$/.test(flavour))
          return new Response(null, { status: 400 });
        await Bun.write(
          `${folder}${flavour}.webp`,
          await request.arrayBuffer(),
        );
        return new Response("saved");
      },
    },
  },
});
console.log(`Bench at ${server.url}`);

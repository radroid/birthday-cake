# Wish Cake

Use Bun to install the frozen lockfile, run `bun test`, then `bun run lint` and `bun run build`. Set `SITE_ORIGIN` to the public HTTPS origin at build time so chat previews get an absolute image URL.

Serve `out/` as static files. Serve `/404.html` for missing paths including `/cake/*` without changing the address. Historical links contain a Latin-1 payload in the request path. Avoid logging those paths. New cakes stay in the URL fragment, which is readable by anyone holding the link.

The cake and the party are drawn in code in `scene/`; the rules for wind, swipes, confetti and the slice are plain functions in `lib/`. The drawn cake in `components/cake.tsx` covers slow loading and phones without WebGL, so keep both able to reach the note. Replace `public/cake.jpg` when the look changes, because it is the picture in chat previews.

## Adding a cake

1. Add it to `lib/flavours.ts`. Its key travels in links people keep, so it can never change or go. Use plain names, not brands.
2. Write its recipe in `scene/cakes/`. A recipe adds surfaces, toppings and the painted inside through the kit in `scene/kit.ts`, which splits everything between the cake and a slice that is one tenth of it.
3. Compare it with a photo of a real one: `bun bench/serve.mjs`, then `http://localhost:4100/?cakes=lemon&view=pair` (`whole`, `slice`, `top` or `pair`; `&light=night` for candlelight). Keep the photos out of the repo.
4. Run `savePictures()` in the console of `http://localhost:4100/?candles=1&size=60` to write the menu pictures in `public/cakes/`.

`bun test` checks that every cake bakes, stays light enough for a phone and cuts cleanly.

Microphone access requires HTTPS or localhost. Test real iOS Safari and Android Chrome with permission granted and denied before launch.

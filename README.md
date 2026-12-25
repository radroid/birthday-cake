# Wish Cake

Use Bun to install the frozen lockfile, run `bun test`, then `bun run lint` and `bun run build`. Set `SITE_ORIGIN` to the public HTTPS origin at build time so chat previews get an absolute image URL.

Serve `out/` as static files. Serve `/404.html` for missing paths including `/cake/*` without changing the address. Historical links contain a Latin-1 payload in the request path. Avoid logging those paths. New cakes stay in the URL fragment, which is readable by anyone holding the link.

## Links

People keep these links, so every one ever sent has to open the same cake forever. `lib/saved-links.test.mts` holds examples: add to them, never change or remove one.

- New links are `/#v2.` and then letters and digits. The cake is JSON with the keys `n` (name), `m` (note), `a` (candles) and `s` (flavour, left out for chocolate), in that order, without blank ones. Its UTF-8 bytes are one big-endian number, written in base 62 with the digits `0-9A-Za-z`.
- `/#v1.` and both `/cake/` formats are only read, never made.
- Never rename, remove or reuse a flavour key.
- A new field is a new optional key, and leaving it out means what happens today. If ignoring it would show the wrong cake, start `v3`.
- Limits in the reader may only widen, and the reader has to be live before the maker uses them.

The cake and the party are drawn in code in `scene/`; the rules for wind, swipes and confetti are plain functions in `lib/`. The drawn cake in `components/cake.tsx` covers slow loading and phones without WebGL, so keep both able to reach the note. Replace `public/cake.jpg` when the cake changes, because it is the picture in chat previews.

Microphone access requires HTTPS or localhost. Test real iOS Safari and Android Chrome with permission granted and denied before launch.

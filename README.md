# Wish Cake

Use Bun to install the frozen lockfile, run `bun test`, then `bun run lint` and `bun run build`. Set `SITE_ORIGIN` to the public HTTPS origin at build time so chat previews get an absolute image URL.

Serve `out/` as static files. Serve `/404.html` for missing paths including `/cake/*` without changing the address. Historical links contain a Latin-1 payload in the request path. Avoid logging those paths. New cakes stay in the URL fragment, which is readable by anyone holding the link.

The cake and the party are drawn in code in `scene/`; the rules for wind, swipes and confetti are plain functions in `lib/`. The drawn cake in `components/cake.tsx` covers slow loading and phones without WebGL, so keep both able to reach the note. Replace `public/cake.jpg` when the cake changes, because it is the picture in chat previews.

Microphone access requires HTTPS or localhost. Test real iOS Safari and Android Chrome with permission granted and denied before launch.

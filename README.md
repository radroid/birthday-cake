# Wish Cake

Use Bun to install the frozen lockfile, run `bun test`, then `bun run lint` and `bun run build`. Set `SITE_ORIGIN` to the public HTTPS origin at build time so chat previews get an absolute image URL.

Serve `out/` as static files. Serve `/404.html` for missing paths including `/cake/*` without changing the address. Historical links contain a Latin-1 payload in the request path. Avoid logging those paths. New cakes stay in the URL fragment, which is readable by anyone holding the link.

Microphone access requires HTTPS or localhost. Test real iOS Safari and Android Chrome with permission granted and denied before launch.

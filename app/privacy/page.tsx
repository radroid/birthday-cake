import Link from "next/link";
export default function Privacy() {
  return (
    <main>
      <h1>Privacy</h1>
      <p>
        New cakes live after the # in your link. Your browser leaves that part
        out of requests to this site. Anyone with the link can read the note,
        including apps you share it with. Older cake links include the note in
        the path sent to the host.
      </p>
      <p>
        Microphone access is optional. Your browser checks sound levels on this
        device. We never record or send audio.
      </p>
      <p>
        We use no cookies or tracking IDs. The host receives ordinary requests
        including your IP address.
      </p>
      <Link href="/">Make a cake</Link>
    </main>
  );
}

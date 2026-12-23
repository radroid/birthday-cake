import "./globals.css";
const title = "A birthday cake for you";
const description =
  "Make a wish, blow out the candles and unwrap your birthday note.";
export const metadata = {
  title,
  description,
  referrer: "no-referrer",
  openGraph: {
    title,
    description,
    images: [
      {
        url: (process.env.SITE_ORIGIN || "") + "/cake.png",
        width: 1200,
        height: 630,
        alt: "A strawberry cake with glowing candles",
      },
    ],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

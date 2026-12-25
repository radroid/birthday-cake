import { Shrikhand } from "next/font/google";
import "./globals.css";
const display = Shrikhand({
  weight: "400",
  subsets: ["latin"],
  variable: "--display",
  display: "swap",
});
const title = "A birthday cake for you";
const description =
  "Make a wish and blow out the candles on your birthday cake.";
export const metadata = {
  title,
  description,
  referrer: "no-referrer",
  openGraph: {
    title,
    description,
    images: [
      {
        url: (process.env.SITE_ORIGIN || "") + "/cake.jpg",
        width: 1200,
        height: 630,
        alt: "A strawberry birthday cheesecake with glowing candles",
      },
    ],
  },
};
export const viewport = { themeColor: "#2a0a22", viewportFit: "cover" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable}>
      <body>{children}</body>
    </html>
  );
}

import type { Style } from "../lib/cake-encoding";
const sponge = {
  chocolate: ["#51202a", "#a75b40", "#863523", "#4b1421"],
  vanilla: ["#d98b40", "#ffe8a3", "#ffc860", "#d98b40"],
  strawberry: ["#b53659", "#ffb9b6", "#ff7186", "#c13654"],
  rainbow: ["#ec4360", "#ffcc53", "#47c8ac", "#8b63de"],
};
export function Cake({
  count,
  flavour = "chocolate",
  digits,
  done = false,
  delays,
}: {
  count: number;
  flavour?: Style;
  digits?: string;
  done?: boolean;
  delays?: number[];
}) {
  const colors = ["#f04d63", "#44aeac", "#ffa82e"];
  return (
    <svg
      viewBox="0 0 360 248"
      aria-hidden="true"
      className={done ? "cake finished" : "cake"}
    >
      <defs>
        <linearGradient id="sponge">
          {sponge[flavour].map((color, i) => (
            <stop key={i} offset={i / 3} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient id="cream">
          <stop stopColor="#ff97a6" />
          <stop offset=".34" stopColor="#fff6dc" />
          <stop offset="1" stopColor="#ffabb1" />
        </linearGradient>
        <radialGradient id="berry" cx=".3" cy=".2" r=".9">
          <stop stopColor="#ff9786" />
          <stop offset=".4" stopColor="#f32b42" />
          <stop offset="1" stopColor="#a70835" />
        </radialGradient>
        <radialGradient id="halo">
          <stop stopColor="#ffcd44" stopOpacity=".8" />
          <stop offset="1" stopColor="#ffad24" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${i % 2 ? 321 + (i % 5) * 7 : 41 - (i % 5) * 7} ${26 + i * 11}) rotate(${i * 64})`}
          fill={colors[i % 3]}
          d={
            i % 4 < 2
              ? "M0 -9Q1 0 7 0Q0 1 0 9Q-1 0 -7 0Q0 -1 0 -9"
              : "M-2 -5h4v10h-4z"
          }
        />
      ))}
      <ellipse cx="180" cy="218" rx="138" ry="25" fill="#46112a" />
      <ellipse cx="180" cy="207" rx="156" ry="31" fill="#50aaa4" />
      <ellipse
        cx="180"
        cy="201"
        rx="156"
        ry="31"
        fill="#cef1df"
        stroke="#fff5d6"
        strokeWidth="4"
      />
      <path fill="url(#sponge)" d="M59 105H301V191C301 233 59 233 59 191Z" />
      {[136, 177].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path
            fill="#af163a"
            d="M59 0C68 35 292 35 301 0v18C292 53 68 53 59 18Z"
          />
          <path
            fill="url(#cream)"
            d="M58 7C72 41 288 41 302 7v14C290 54 70 54 58 21Z"
          />
        </g>
      ))}
      <path
        fill="url(#cream)"
        d="M54 102H306v26q-4 19-14 5t-19 9v19a10 10 0 0 1-20 0v-10q-2-16-14-7t-28 5q-15-5-16 13a12 12 0 0 1-24 0q0-16-17-13t-26-3q-18-8-18 10v7a10 10 0 0 1-20 0v-19q-2-17-16-8t-20-9Z"
      />
      <ellipse cx="180" cy="102" rx="126" ry="33" fill="#fff0cf" />
      {Array.from({ length: count }, (_, i) => {
        const back = count > 6 && i % 2 === 0;
        const x =
          180 +
          (i - (count - 1) / 2) *
            Math.min(digits ? 46 : 37, 190 / Math.max(count - 1, 1));
        return (
          <g
            key={i}
            transform={`translate(${x} ${back ? -5 : count > 6 ? 9 : 0})`}
          >
            {digits ? (
              <text
                x="0"
                y="101"
                textAnchor="middle"
                fontFamily="system-ui"
                fontSize="64"
                fontWeight="900"
                fill={colors[i % 3]}
                stroke="#fff9e5"
                strokeWidth="5"
                paintOrder="stroke"
              >
                {digits[i]}
              </text>
            ) : (
              <>
                <rect
                  x="-6"
                  y="53"
                  width="12"
                  height="51"
                  rx="3"
                  fill={colors[i % 3]}
                />
                <path
                  stroke="white"
                  strokeWidth="4"
                  d="M-6 65l12-7m-12 19l12-7m-12 19l12-7m-12 19l12-7"
                />
              </>
            )}
            <path stroke="#542535" strokeWidth="2" d="M0 54v-9" />
            {!done && (
              <g
                className={delays ? "snuff" : undefined}
                style={{
                  animationDelay: delays ? delays[i] + "ms" : undefined,
                }}
              >
                <g className="fire" style={{ animationDelay: i * -0.23 + "s" }}>
                  <circle cy="36" r="25" fill="url(#halo)" />
                  <path fill="#ff861c" d="M0 19Q-19 46 0 49Q17 46 0 19" />
                  <path fill="#fff9a6" d="M0 31Q-10 48 0 48Q10 48 0 31" />
                </g>
              </g>
            )}
            {delays && (
              <path
                className="smoke"
                style={{ animationDelay: delays[i] + 65 + "ms" }}
                d="M0 46 C-10 36 12 34 3 24 S-1 12 4 9"
                stroke="#ffefd9"
                strokeLinecap="round"
                strokeWidth="2"
                fill="none"
              />
            )}
          </g>
        );
      })}
      {Array.from({ length: 9 }, (_, i) => (
        <g
          key={i}
          transform={`translate(${68 + i * 28} ${116 - (i - 4) ** 2 * 1.3})`}
        >
          {i % 2 ? (
            <path
              fill="#fffdf1"
              stroke="#ffdbbb"
              d="M-15 4Q-18-6-5-11L1-23Q20-6 15 4Q0 15-15 4"
            />
          ) : (
            <>
              <circle r="13" fill="url(#berry)" />
              <ellipse
                cx="-5"
                cy="-6"
                rx="4"
                ry="2"
                fill="#ffe5ce"
                transform="rotate(-25)"
              />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

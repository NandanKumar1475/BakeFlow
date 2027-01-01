import { ui } from "./locale";
import React from "react";
type Options = {
  Kg: string;
  Recipe: string;
  Shape: string;
  Design: string;
  Message: string;
  Flavour: string;
};
const forms: Record<string, string> = {
  Round: "M0 -90 A90 90 0 1 1 0 90 A90 90 0 1 1 0 -90Z",
  Square:
    "M-74 -85 H74 Q85 -85 85 -74 V74 Q85 85 74 85 H-74 Q-85 85 -85 74 V-74 Q-85 -85 -74 -85 Z",
  Heart:
    "M0 85 C-14 67 -100 14 -100 -34 C-100 -85 -40 -106 0 -58 C40 -106 100 -85 100 -34 C100 14 14 67 0 85 Z",
};
function wrap(text: string) {
  let pieces = Array.from(
    new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text),
    (s) => s.segment,
  );
  let lines: string[] = [];
  while (pieces.length) {
    let last = pieces.slice(0, 13).lastIndexOf(" ");
    let n = pieces.length > 13 && last > 6 ? last + 1 : 13;
    lines.push(pieces.splice(0, n).join("").trim());
  }
  return lines;
}
export function CakePreview({
  options: o,
  name,
  t,
}: {
  options: Options;
  name: string;
  t: (key: string) => string;
}) {
  const colour = (o.Flavour === "Original" ? name : o.Flavour).toLowerCase();
  const cocoa = /choc|fudge|mocha|coffee/.test(colour);
  const icing = cocoa
    ? "#694033"
    : /berry|velvet|rose/.test(colour)
      ? "#f6c9cd"
      : /pista/.test(colour)
        ? "#d5dcb6"
        : "#fff0d5";
  const outline = forms[o.Shape],
    lines = wrap(o.Message);
  return (
    <figure className="sketch">
      <svg
        viewBox="-125 -108 250 228"
        role="img"
        aria-label={
          o.Shape +
          ui(" cake with ") +
          o.Design +
          ui(" decoration and message ") +
          o.Message
        }
      >
        <ellipse cy="14" rx="113" ry="104" fill="#160711" opacity=".08" />
        <ellipse cy="9" rx="113" ry="104" fill="#fbfaf5" stroke="#dfc8b6" />
        <path
          d={outline}
          transform="translate(0 13)"
          fill={cocoa ? "#472320" : "#d29575"}
        />
        <path d={outline} fill={icing} />
        <path
          d={outline}
          transform="scale(.935)"
          fill="none"
          stroke={cocoa ? "#b7795b" : "#fffdf3"}
          strokeWidth="10"
          strokeDasharray="1 10"
          strokeLinecap="round"
        />
        {o.Design === "Birthday" &&
          Array.from({ length: 23 }, (_, i) => {
            let angle = (2 * Math.PI * i) / 23;
            return (
              <rect
                key={i}
                x={Math.cos(angle) * 65}
                y={Math.sin(angle) * 50 - 7}
                width="5"
                height="2.5"
                rx="1"
                fill={["#b63d61", "#efaa33", "#80b79c", "#fff"][i % 4]}
                transform={"rotate(" + (i % 2 ? 10 : -10) + ")"}
              />
            );
          })}
        {o.Design === "Floral" &&
          [
            [-57, -54],
            [-36, -64],
            [-64, -31],
            [55, -62],
            [69, -42],
          ].map(([x, y], i) => (
            <g key={i} transform={"translate(" + x + " " + y + ")"}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse
                  key={a}
                  cy="-7"
                  rx="5"
                  ry="7"
                  transform={"rotate(" + a + ")"}
                  fill={i % 2 ? "#bc536c" : "#f899a2"}
                />
              ))}
              <circle r="4" fill="#ffe6a1" />
            </g>
          ))}
        {lines.map((line, i) => (
          <text
            key={i}
            fill={cocoa ? "#fff2db" : "#78233e"}
            fontSize="14"
            fontStyle="italic"
            fontFamily="Fraunces,serif"
            textAnchor="middle"
            y={
              (i - (lines.length - 1) / 2) * 15 + (o.Shape === "Heart" ? -5 : 4)
            }
            textLength={Math.min(108, Array.from(line).length * 7)}
            lengthAdjust="spacingAndGlyphs"
          >
            {line}
          </text>
        ))}
      </svg>
      <figcaption>
        {t("Design sketch")} · {o.Kg} {ui("kg")}
        <br />
        {t("Final finish varies by baker.")}
      </figcaption>
    </figure>
  );
}

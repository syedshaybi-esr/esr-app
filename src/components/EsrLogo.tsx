/**
 * ESR's logo, redrawn as a vector from the mark on its Instagram and Facebook posts:
 * a "repeat" frame holding a knife and fork (eat) and a bed (sleep), above the ESR wordmark.
 * It draws in currentColor, so set `color` to theme it.
 */
export function EsrLogo({ height = 52, title = "ESR · Eat Sleep Repeat" }: { height?: number; title?: string }) {
  return (
    <svg className="esr-logo" viewBox="0 0 184 184" height={height} width={height} role="img" aria-label={title}>
      <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        {/* repeat frame: two open loops with arrowheads */}
        <path d="M40 18H174V104H162" />
        <path d="M137 104H10V18H22" />
        <path d="M16 12l6 6-6 6" />
        <path d="M167 98l-6 6 6 6" />
      </g>
      <g fill="currentColor">
        {/* knife: blade points up-left */}
        <g transform="translate(41 63) rotate(-36)">
          <path d="M-1.2-34C5-30 6.4-18 5.4-5H-4.2C-5.4-18-5.6-29-1.2-34Z" />
          <rect x="-2.5" y="-3" width="5" height="30" rx="2.5" />
        </g>
        {/* fork: tines point up-right */}
        <g transform="translate(45 63) rotate(38)">
          <rect x="-7.2" y="-31" width="2.4" height="20" rx="1.2" />
          <rect x="-3.2" y="-31" width="2.4" height="20" rx="1.2" />
          <rect x="0.8" y="-31" width="2.4" height="20" rx="1.2" />
          <rect x="4.8" y="-31" width="2.4" height="20" rx="1.2" />
          <rect x="-7.2" y="-15" width="14.4" height="9" rx="4.5" />
          <rect x="-2.4" y="-9" width="4.8" height="35" rx="2.4" />
        </g>
        {/* bed */}
        <rect x="84" y="44" width="6" height="35" rx="2.5" />
        <rect x="155" y="44" width="6" height="35" rx="2.5" />
        <rect x="87" y="63" width="71" height="6" rx="2" />
        <circle cx="98" cy="54.5" r="4" />
        <path d="M106 52.5c0-2.2 1.8-3.5 4-3.5h28c6 0 11 2.4 12 5.3.4 1.2-.4 2.2-1.6 2.2H108c-1.1 0-2-.9-2-2z" />
      </g>
      <text
        x="92"
        y="178"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="'Open Sans','Segoe UI','Helvetica Neue',Arial,sans-serif"
        fontWeight="600"
        fontSize="72"
        textLength="156"
        lengthAdjust="spacingAndGlyphs"
      >
        ESR
      </text>
    </svg>
  );
}

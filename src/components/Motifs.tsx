import type { SVGProps } from "react";

/**
 * Stepped ikat diamond. Real bandha motifs are built from tied yarn bundles,
 * so their edges are stair-stepped and slightly misregistered row to row —
 * the "feathered" ikat blur. `jitter` shifts each row a little to mimic it.
 */
export function IkatDiamond({
  size = 11,
  cell = 4,
  color = "var(--rani)",
  core = "var(--kala)",
  jitter = true,
  animated = false,
  className = "",
}: {
  size?: number;
  cell?: number;
  color?: string;
  core?: string;
  jitter?: boolean;
  animated?: boolean;
  className?: string;
}) {
  const half = Math.floor(size / 2);
  const rows = [];
  for (let r = 0; r < size; r++) {
    const span = half - Math.abs(half - r); // 0..half..0
    const shift = jitter ? [0, 0.6, -0.5, 0.4, -0.7, 0.3][r % 6] : 0;
    const cells = [];
    for (let c = half - span; c <= half + span; c++) {
      const inner = Math.abs(c - half) + Math.abs(r - half) <= Math.max(0, half - 3);
      cells.push(<rect key={c} x={c * cell + shift} y={r * cell} width={cell} height={cell} fill={inner ? core : color} />);
    }
    rows.push(
      <g key={r} className={animated ? "weave-row" : undefined} style={animated ? { animationDelay: `${r * 0.12}s` } : undefined}>
        {cells}
      </g>,
    );
  }
  const w = size * cell + 2;
  return (
    <svg viewBox={`-1 0 ${w} ${size * cell}`} width={w} height={size * cell} aria-hidden className={className}>
      {rows}
    </svg>
  );
}

/** Logo: an ikat diamond on a black loom square with a checked selvedge. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={className}>
      <rect width="40" height="40" fill="var(--kala)" />
      <g fill="var(--kora-light)">
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={i * 4} y={i % 2 ? 36 : 34} width="2" height="2" opacity="0.9" />
        ))}
      </g>
      {[
        [16, 6, 8],
        [12, 10, 16],
        [8, 14, 24],
        [12, 18, 16],
        [16, 22, 8],
      ].map(([x, y, w], i) => (
        <rect key={i} x={x + (i % 2 ? 0.8 : 0)} y={y} width={w} height="4" fill="var(--rani)" />
      ))}
      <rect x="18" y="14" width="4" height="4" fill="var(--kala)" />
      <rect x="16" y="26" width="8" height="2" fill="var(--suga)" />
    </svg>
  );
}

type IconName = "camera" | "gallery" | "mic" | "stop" | "speaker" | "download" | "share" | "plus" | "copy" | "arrow" | "check" | "weave";

/** Hand-drawn line icons — square caps to match the loom grid. */
export function Icon({ name, className = "h-5 w-5", ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "square" as const, strokeLinejoin: "miter" as const };
  const paths: Record<IconName, React.ReactNode> = {
    camera: (
      <>
        <path {...p} d="M3 8h4l2-3h6l2 3h4v11H3z" />
        <circle {...p} cx="12" cy="13" r="3.5" />
      </>
    ),
    gallery: (
      <>
        <path {...p} d="M3 4h18v16H3z" />
        <path {...p} d="M3 16l5-5 4 4 3-3 6 6" />
        <path {...p} d="M15 8h1" />
      </>
    ),
    mic: (
      <>
        <path {...p} d="M9 3h6v10H9z" />
        <path {...p} d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3" />
      </>
    ),
    stop: <path d="M7 7h10v10H7z" fill="currentColor" />,
    speaker: (
      <>
        <path {...p} d="M4 9h4l5-4v14l-5-4H4z" />
        <path {...p} d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
      </>
    ),
    download: <path {...p} d="M12 4v11M7 10l5 5 5-5M4 20h16" />,
    share: <path {...p} d="M14 5l6 5-6 5M20 10H10a6 6 0 0 0-6 6v3" />,
    plus: <path {...p} d="M12 5v14M5 12h14" />,
    copy: (
      <>
        <path {...p} d="M8 8h12v12H8z" />
        <path {...p} d="M4 16V4h12" />
      </>
    ),
    arrow: <path {...p} d="M4 12h15M13 6l6 6-6 6" />,
    check: <path {...p} d="M4 12l5 5L20 6" />,
    weave: (
      <>
        <path {...p} d="M4 4v16M9 4v16M14 4v16M19 4v16" strokeWidth={1.2} />
        <path {...p} d="M2 9h20M2 15h20" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} {...rest}>
      {paths[name]}
    </svg>
  );
}

/** A thin band of pasapalli checks used as a section edge. */
export function Selvedge({ className = "", rani = false }: { className?: string; rani?: boolean }) {
  return <div aria-hidden className={`${rani ? "pasapalli-rani" : "pasapalli-sm"} h-2 w-full ${className}`} />;
}

import { useId } from "react";

const PETAL_ANGLES = [0, 40, 80, 120, 160, 200, 240, 280, 320];

/** La flor del letrero. */
export function Flower({
  x,
  y,
  scale,
}: {
  x: number;
  y: number;
  scale: number;
}) {
  return (
    <g stroke="#7A3A10" strokeWidth={1}>
      {PETAL_ANGLES.map((angle) => (
        <ellipse
          key={angle}
          cx={x}
          cy={y - 8.2 * scale}
          rx={3.9 * scale}
          ry={7.5 * scale}
          fill="#F5B31B"
          transform={`rotate(${angle} ${x} ${y})`}
        />
      ))}
      <circle cx={x} cy={y} r={4.2 * scale} fill="#D7261E" stroke="#5A2A10" />
    </g>
  );
}

/** El letrero de la marca, tomado del diseño aprobado. */
export function Logo({ className }: { className?: string }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}${name})`;
  return (
    <svg
      role="img"
      aria-label="Saray Arte y Detalles"
      className={className}
      viewBox="0 0 300 116"
    >
      <defs>
        <linearGradient id={`${id}rainbow`} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#C81E1E" />
          <stop offset=".18" stopColor="#F07A16" />
          <stop offset=".34" stopColor="#F5B31B" />
          <stop offset=".5" stopColor="#2E9E4F" />
          <stop offset=".66" stopColor="#1C8FB0" />
          <stop offset=".82" stopColor="#6A3FA0" />
          <stop offset="1" stopColor="#E0177A" />
        </linearGradient>
        <linearGradient id={`${id}wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A65A26" />
          <stop offset=".5" stopColor="#6B3418" />
          <stop offset="1" stopColor="#4A220E" />
        </linearGradient>
        <linearGradient id={`${id}shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
      </defs>
      <rect
        x="10"
        y="12"
        width="288"
        height="86"
        rx="43"
        fill="#2A1408"
        opacity=".3"
      />
      <rect x="4" y="4" width="288" height="86" rx="43" fill={paint("wood")} />
      <rect
        x="12"
        y="12"
        width="272"
        height="70"
        rx="35"
        fill={paint("rainbow")}
      />
      <rect
        x="12"
        y="12"
        width="272"
        height="70"
        rx="35"
        fill={paint("shade")}
      />
      <path
        d="M28 34c0-4 6-5 8-2s-1 8-6 7-8-6-5-11 11-7 15-2M252 58c0-4 6-5 8-2s-1 8-6 7-8-6-5-11 11-7 15-2M60 70c10-8 22-8 30 0M214 24c8 6 10 14 6 22M236 30c0-4 6-5 8-2s-1 8-6 7-8-6-5-11 11-7 15-2"
        fill="none"
        stroke="#FFF3DC"
        strokeOpacity=".75"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Flower x={40} y={58} scale={1} />
      <Flower x={258} y={34} scale={0.8} />
      <path
        d="M42 16h212a30 30 0 0 1 22 10H20a30 30 0 0 1 22-10z"
        fill={paint("shine")}
      />
      <g
        fontFamily="Lobster, cursive"
        fontSize="54"
        textAnchor="middle"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <text x="150" y="66" fill="#1A120C" stroke="#1A120C" strokeWidth="15">
          Saray
        </text>
        <text x="150" y="66" fill="#fff" stroke="#fff" strokeWidth="8">
          Saray
        </text>
        <text x="150" y="66" fill="#1A120C">
          Saray
        </text>
      </g>
      <rect
        x="68"
        y="84"
        width="164"
        height="26"
        rx="13"
        fill="#6B3418"
        stroke="#F5B31B"
        strokeWidth="2"
      />
      <text
        x="150"
        y="102"
        textAnchor="middle"
        fontFamily="DM Sans, sans-serif"
        fontSize="12"
        fontWeight="700"
        letterSpacing="2.6"
        fill="#FFF6E9"
        aria-hidden="true"
      >
        ARTE &amp; DETALLES
      </text>
    </svg>
  );
}

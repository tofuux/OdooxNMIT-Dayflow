import { Link } from "react-router-dom";

type DayflowLogoProps = {
  compact?: boolean;
  light?: boolean;
};

export function DayflowLogo({ compact = false, light = false }: DayflowLogoProps) {
  const color = light ? "#ffffff" : "#1F2933";

  return (
    <Link to="/" className="inline-flex items-center gap-3" aria-label="Dayflow home">
      <svg width="32" height="32" fill="none" viewBox="0 0 256 256" aria-hidden="true">
        <path
          d="M64 128h.5L32 95 0 64V0h64l64 64v.5L161 32l31-32h64v64l-64 64h-64v64l-32 31-32.5 33H0v-64zm192 64-32 31-32.5 33H128v-64l64-64h64z"
          fill={color}
        />
      </svg>
      {!compact && (
        <span className="font-heading text-xl tracking-[-0.02em]" style={{ color }}>
          Dayflow
        </span>
      )}
    </Link>
  );
}

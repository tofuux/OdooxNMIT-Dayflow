import { Link } from "react-router-dom";
import dayflowLogo from "../../assets/dayflow-logo.png";
import dayflowIcon from "../../assets/dayflow-icon.png";

type DayflowLogoProps = {
  compact?: boolean;
  lockup?: boolean;
  light?: boolean;
};

export function DayflowLogo({ compact = false, lockup = false }: DayflowLogoProps) {
  if (lockup) {
    return (
      <Link to="/" className="dayflow-brand dayflow-brand-lockup" aria-label="Dayflow home">
        <img src={dayflowIcon} alt="" className="dayflow-brand-mark" />
        <span className="dayflow-brand-wordmark">Dayflow</span>
      </Link>
    );
  }

  return (
    <Link to="/" className={`dayflow-brand${compact ? " is-compact" : ""}`} aria-label="Dayflow home">
      <img
        src={compact ? dayflowIcon : dayflowLogo}
        alt="Dayflow"
        className="dayflow-brand-image"
      />
    </Link>
  );
}

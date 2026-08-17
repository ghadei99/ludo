type Props = {
  color: string;
  legal: boolean;
  dim: boolean;
  selected: boolean;
  flash?: string;
  disabled: boolean;
  label: string;
  onSelect: () => void;
};

export function GotiPiece({ color, legal, dim, selected, flash, disabled, label, onSelect }: Props) {
  return (
    <button
      type="button"
      className={`goti-btn ${legal ? "is-legal" : ""} ${dim ? "is-dim" : ""} ${selected ? "is-selected" : ""}`}
      data-flash={flash}
      disabled={disabled}
      aria-label={label}
      onClick={() => {
        if (!disabled) {
          onSelect();
        }
      }}
    >
      {legal ? <span className="goti-halo" aria-hidden /> : null}
      <span className="goti-cell-pad" aria-hidden />
      <span className="goti-lift" aria-hidden>
        <svg viewBox="0 0 64 80" className={`goti-svg goti-${color}`}>
          <ellipse cx="32" cy="75" rx="18" ry="4.2" className="goti-shadow" />
          <ellipse cx="32" cy="72" rx="13" ry="3.2" className="goti-base" />
          <path d="M20 44 C20 30 24 20 32 20 C40 20 44 30 44 44 C44 55 39 63 32 70 C25 63 20 55 20 44Z" className="goti-body" />
          <ellipse cx="32" cy="46" rx="9" ry="13" className="goti-belly" />
          <circle cx="32" cy="22" r="11.5" className="goti-head" />
          <ellipse cx="27" cy="18" rx="4.5" ry="2.8" className="goti-shine" />
        </svg>
      </span>
    </button>
  );
}

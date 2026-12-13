export function BrandMark({
  mark,
  label,
  iconSrc,
  slot,
  className = ""
}: {
  mark: string;
  label: string;
  /** Optional image (the product icon). Falls back to the text mark when absent. */
  iconSrc?: string;
  slot?: string;
  className?: string;
}) {
  if (iconSrc) {
    return (
      <img
        slot={slot}
        className={`brand-mark brand-mark--icon ${className}`.trim()}
        src={iconSrc}
        alt={label}
        width={30}
        height={30}
      />
    );
  }
  return (
    <span slot={slot} className={`brand-mark ${className}`.trim()} role="img" aria-label={label}>
      {mark}
    </span>
  );
}

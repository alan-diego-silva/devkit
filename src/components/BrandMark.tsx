export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <rect x="1" y="1" width="22" height="22" rx="3" fill="#111111" />
      <rect x="3" y="3" width="8" height="8" rx="1" fill="#ffd84d" />
      <rect x="13" y="3" width="8" height="8" rx="1" fill="#4d6fff" />
      <rect x="3" y="13" width="8" height="8" rx="1" fill="#ff6b5e" />
      <rect x="13" y="13" width="8" height="8" rx="1" fill="#b8f34a" />
    </svg>
  );
}

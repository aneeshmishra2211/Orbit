export function OrbitLogo({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M 27.03 14.06 A 11.2 11.2 0 1 1 17.94 4.97"
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M 9.72 16.55 A 6.3 6.3 0 1 1 15.45 22.28"
        stroke={color}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.6" fill={color} />
      <circle cx="23.92" cy="8.08" r="2.6" fill={color} />
    </svg>
  );
}

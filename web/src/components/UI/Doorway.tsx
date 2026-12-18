/** Line illustration of a Chettinad doorway with a kolam at the threshold; `progress` draws the kolam. */
export function Doorway({ progress = 1, className = '' }: { progress?: number; className?: string }) {
  const len = 620;
  return (
    <svg viewBox="0 0 240 300" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M40 250V96c0-44 36-74 80-74s80 30 80 74v154" />
      <path d="M58 250V102c0-34 28-60 62-60s62 26 62 60v148" opacity="0.7" />
      <path d="M78 250V118c0-22 19-40 42-40s42 18 42 40v132" />
      <path d="M120 78v172" opacity="0.6" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} opacity="0.75">
          <rect x="86" y={126 + i * 24} width="26" height="18" rx="2" />
          <rect x="128" y={126 + i * 24} width="26" height="18" rx="2" />
          <circle cx="99" cy={135 + i * 24} r="3" />
          <circle cx="141" cy={135 + i * 24} r="3" />
        </g>
      ))}
      <path d="M30 250h180M22 262h196M14 274h212" />
      {Array.from({ length: 13 }).map((_, i) => (
        <path key={i} d={`M${66 + i * 9} 84q4 10 0 18q-4-8 0-18z`} fill="currentColor" opacity="0.55" stroke="none" />
      ))}
      <path d="M62 84q58 14 116 0" opacity="0.8" />
      <g transform="translate(120 287)" strokeWidth="1.2">
        <path
          d="M-60 0c10-12 20-12 30 0s20 12 30 0 20-12 30 0 20 12 30 0M-60 0c10 12 20 12 30 0s20-12 30 0 20 12 30 0 20-12 30 0"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - progress)}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(.22,1,.36,1)' }}
        />
      </g>
    </svg>
  );
}

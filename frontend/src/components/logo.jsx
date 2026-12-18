export default function Logo({ size = 46 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className="logo-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mm-pill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7cc4ff" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="mm-bell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f87171" />
          <stop offset="1" stopColor="#dc2626" />
        </linearGradient>
      </defs>

      {/* White rounded tile */}
      <rect width="48" height="48" rx="12" fill="#ffffff" />

      {/* Capsule, tilted from bottom left to top right */}
      <g transform="rotate(-45 24 24)">
        <rect x="8" y="17" width="32" height="14" rx="7" fill="url(#mm-pill)" />
        <line
          x1="24"
          y1="17"
          x2="24"
          y2="31"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <rect
          x="11"
          y="19"
          width="8"
          height="3"
          rx="1.5"
          fill="#ffffff"
          fillOpacity="0.6"
        />
      </g>

      {/* Bell, top left */}
      <path
        d="M11 19 C11 13.5 13 11 15.5 11 C18 11 20 13.5 20 19 L21 21 L10 21 Z"
        fill="url(#mm-bell)"
      />
      <circle cx="15.5" cy="23" r="1.6" fill="#facc15" />
      <circle
        cx="19.5"
        cy="12"
        r="2.6"
        fill="#ef4444"
        stroke="#ffffff"
        strokeWidth="1"
      />

      {/* Clock, bottom right */}
      <circle
        cx="33"
        cy="33"
        r="7.5"
        fill="#ffffff"
        stroke="#1d4ed8"
        strokeWidth="2"
      />
      <line
        x1="33"
        y1="33"
        x2="33"
        y2="28.5"
        stroke="#1d4ed8"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line
        x1="33"
        y1="33"
        x2="36.5"
        y2="33"
        stroke="#1d4ed8"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="33" cy="33" r="0.9" fill="#1d4ed8" />
    </svg>
  );
}

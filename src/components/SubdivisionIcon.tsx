import type { Subdivision } from '../types/metronome';

interface SubdivisionIconProps {
  subdivision: Subdivision;
  className?: string;
}

export function SubdivisionIcon({ subdivision, className = 'w-7 h-7' }: SubdivisionIconProps) {
  if (subdivision === 1) {
    // Quarter note
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <ellipse
          cx="13.5"
          cy="23.5"
          rx="4.2"
          ry="3"
          transform="rotate(-18 13.5 23.5)"
          fill="currentColor"
        />
        <path d="M17.2 22.5V6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (subdivision === 2) {
    // Two eighth notes beamed
    return (
      <svg viewBox="0 0 36 32" fill="none" className={className} aria-hidden="true">
        <ellipse
          cx="9.5"
          cy="24"
          rx="3.8"
          ry="2.7"
          transform="rotate(-18 9.5 24)"
          fill="currentColor"
        />
        <ellipse
          cx="24.5"
          cy="24"
          rx="3.8"
          ry="2.7"
          transform="rotate(-18 24.5 24)"
          fill="currentColor"
        />
        <path
          d="M12.8 23V8.5H27.8V23"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M12.8 8.5H27.8" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (subdivision === 3) {
    // Triplet eighth notes
    return (
      <svg viewBox="0 0 44 32" fill="none" className={className} aria-hidden="true">
        <text
          x="22"
          y="8.5"
          textAnchor="middle"
          fill="currentColor"
          fontSize="9"
          fontWeight="600"
          fontFamily="system-ui, sans-serif"
        >
          3
        </text>
        <ellipse
          cx="8"
          cy="25"
          rx="3.2"
          ry="2.3"
          transform="rotate(-18 8 25)"
          fill="currentColor"
        />
        <ellipse
          cx="20.5"
          cy="25"
          rx="3.2"
          ry="2.3"
          transform="rotate(-18 20.5 25)"
          fill="currentColor"
        />
        <ellipse
          cx="33"
          cy="25"
          rx="3.2"
          ry="2.3"
          transform="rotate(-18 33 25)"
          fill="currentColor"
        />
        <path
          d="M10.8 24V12H35.8V24M23.3 24V12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M10.8 12H35.8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Four sixteenth notes double-beamed
  return (
    <svg viewBox="0 0 48 32" fill="none" className={className} aria-hidden="true">
      <ellipse
        cx="6.5"
        cy="25"
        rx="2.9"
        ry="2.1"
        transform="rotate(-18 6.5 25)"
        fill="currentColor"
      />
      <ellipse
        cx="17.2"
        cy="25"
        rx="2.9"
        ry="2.1"
        transform="rotate(-18 17.2 25)"
        fill="currentColor"
      />
      <ellipse
        cx="27.8"
        cy="25"
        rx="2.9"
        ry="2.1"
        transform="rotate(-18 27.8 25)"
        fill="currentColor"
      />
      <ellipse
        cx="38.5"
        cy="25"
        rx="2.9"
        ry="2.1"
        transform="rotate(-18 38.5 25)"
        fill="currentColor"
      />
      <path
        d="M9 24V9.5H41V24M19.7 24V9.5M30.3 24V9.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9 9.5H41M9 14H41" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

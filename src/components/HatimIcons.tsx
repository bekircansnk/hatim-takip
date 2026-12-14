import React from "react";

interface IconProps {
  className?: string;
}

/** 8 köşeli geometrik Rub el Hizb mühür ikonu (Sparkles yerine) */
export function RubElHizbIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="5" y="5" width="14" height="14" rx="1.5" />
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="1.5"
        transform="rotate(45 12 12)"
      />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Minimalist açık Mushaf / Rahle marka ikonu */
export function MushafMarkIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 6.5c-2.6-1.6-5.8-1.9-8.5-1v11.5c2.7-.9 5.9-.6 8.5 1 2.6-1.6 5.8-1.9 8.5-1V5.5c-2.7-.9-5.9-.6-8.5 1Z" />
      <path d="M12 6.5V18" />
      <path d="M8.5 21 12 18l3.5 3" />
    </svg>
  );
}

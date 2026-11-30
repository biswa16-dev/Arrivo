interface GolfCartIconProps {
  className?: string;
}

export function GolfCartIcon({ className = "h-4 w-4" }: GolfCartIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Roof canopy */}
      <path d="M5 6h11l2 2" />
      {/* Roof pillars */}
      <path d="M7 6v6" />
      <path d="M15 6l1.5 6" />
      {/* Cart body */}
      <path d="M4 12h14l2 2.5V17H4v-5z" />
      {/* Seat & steering */}
      <path d="M10 12v-2.5" />
      <path d="M15 11l-1.5 1" />
      {/* Wheels */}
      <circle cx="7.5" cy="17.5" r="2" fill="#ffffff" />
      <circle cx="16.5" cy="17.5" r="2" fill="#ffffff" />
    </svg>
  );
}

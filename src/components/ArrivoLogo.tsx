interface ArrivoLogoProps {
  className?: string;
  size?: number;
}

export function ArrivoLogo({ className = "", size = 38 }: ArrivoLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Arrivo logo"
    >
      <rect width="100" height="100" rx="22" fill="#1E1B3A" />
      {/* Upper A frame (left leg + upper-right leg) */}
      <path
        d="M17.5 74.5C15.8 73.2 15.6 70.8 16.8 68.5L35.4 28.2C37.2 24.4 41.8 24.4 43.6 28.3L52.6 47.8L44.2 51.4L39.4 40.3L28.8 63.2L17.5 74.5Z"
        fill="#FFFFFF"
      />
      {/* Detached lower-right leg of A */}
      <path d="M46.5 58.6L55.2 54.8L62.8 73.2H52.8L46.5 58.6Z" fill="#FFFFFF" />
      {/* Sweeping upward-right arrow crossbar */}
      <path
        d="M17.2 74.4C15.5 72.5 16.5 69.2 19.2 67.8C41.5 56.2 63.5 42.4 82.8 28.4L77.6 26.8C76.7 26.5 76.9 25.1 77.9 25.1L89.6 24.9C90.6 24.9 91.2 25.9 90.7 26.8L84.8 36.8C84.3 37.6 83 37.3 83 36.3L83.2 31.1C64.2 46.8 43.4 61.8 21.8 74.8C19.8 75.9 18.2 75.5 17.2 74.4Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

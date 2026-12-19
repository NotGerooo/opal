interface OpalMarkProps {
  className?: string;
}

/** Símbolo geométrico minimalista de Opal en un solo trazo. */
export function OpalMark({ className = "w-4 h-4" }: OpalMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.75L20.25 7.5V16.5L12 21.25L3.75 16.5V7.5L12 2.75Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.5L16.1 9.85V14.15L12 16.5L7.9 14.15V9.85L12 7.5Z"
        fill="currentColor"
        fillOpacity="0.88"
      />
    </svg>
  );
}

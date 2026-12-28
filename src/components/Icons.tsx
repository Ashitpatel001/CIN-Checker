interface IconProps {
  className?: string;
}

export function CheckCircleIcon({ className = 'h-4 w-4 shrink-0' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="8" />
      <path d="M6.75 10.25 9 12.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AlertTriangleIcon({ className = 'h-4 w-4 shrink-0' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <path
        d="M8.85 3.65a1.33 1.33 0 0 1 2.3 0l6.15 10.65A1.33 1.33 0 0 1 16.15 16.3H3.85a1.33 1.33 0 0 1-1.15-2l6.15-10.65Z"
        strokeLinejoin="round"
      />
      <path d="M10 7.75v3.5" strokeLinecap="round" />
      <circle cx="10" cy="13.75" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function XCircleIcon({ className = 'h-4 w-4 shrink-0' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="8" />
      <path d="m7.5 7.5 5 5m0-5-5 5" strokeLinecap="round" />
    </svg>
  );
}

export function InfoIcon({ className = 'h-4 w-4 shrink-0' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="8" />
      <path d="M10 9.25v4.25" strokeLinecap="round" />
      <circle cx="10" cy="6.65" r="0.65" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ExternalLinkIcon({ className = 'h-4 w-4 shrink-0' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      aria-hidden="true"
    >
      <path
        d="M11.5 3.75h4.75v4.75m0-4.75L9.5 10.5M15.25 11.75v3.5a1.5 1.5 0 0 1-1.5 1.5h-9a1.5 1.5 0 0 1-1.5-1.5v-9a1.5 1.5 0 0 1 1.5-1.5h3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DownloadIcon({ className = 'h-4 w-4 shrink-0' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <path
        d="M10 3.5v8.75m0 0-3.25-3.25M10 12.25l3.25-3.25M4.25 14.25v1.25a1 1 0 0 0 1 1h9.5a1 1 0 0 0 1-1v-1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'h-4 w-4 shrink-0' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden="true"
    >
      <path d="m5.75 7.75 4.25 4.5 4.25-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

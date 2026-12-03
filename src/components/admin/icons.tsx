import type { SVGProps } from "react";

// Small line icons for the admin. Decorative: every button that uses one
// carries its own accessible name.

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const GripIcon = () => (
  <Icon fill="currentColor" stroke="none">
    {[3.5, 8, 12.5].flatMap((y) => [
      <circle key={`a${y}`} cx={6} cy={y} r={1.15} />,
      <circle key={`b${y}`} cx={10} cy={y} r={1.15} />,
    ])}
  </Icon>
);

export const ChevronIcon = ({ open }: { open: boolean }) => (
  <Icon className={`transition-transform ${open ? "rotate-90" : ""}`}>
    <path d="M6 3.5 10.5 8 6 12.5" />
  </Icon>
);

export const CopyIcon = () => (
  <Icon>
    <rect x={5.5} y={5.5} width={8} height={8} rx={1.5} />
    <path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon>
    <path d="M2.5 4.5h11M6.5 2.5h3M4 4.5l.6 8.1a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.1M6.75 7v4M9.25 7v4" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M8 3v10M3 8h10" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon>
    <path d="m4 4 8 8M12 4l-8 8" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon>
    <path d="m3 8.5 3 3 7-7" />
  </Icon>
);

export const AlertIcon = () => (
  <Icon>
    <circle cx={8} cy={8} r={6.25} />
    <path d="M8 4.75v3.75M8 11h.01" />
  </Icon>
);

export const ExternalIcon = () => (
  <Icon>
    <path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />
  </Icon>
);

export const CalendarIcon = () => (
  <Icon>
    <rect x={2.5} y={3.5} width={11} height={10} rx={1.5} />
    <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
  </Icon>
);

export const ChevronDownIcon = () => (
  <Icon>
    <path d="m4 6 4 4 4-4" />
  </Icon>
);

export const UploadIcon = () => (
  <Icon>
    <path d="M8 10.5V2.5M4.75 5.5 8 2.25l3.25 3.25M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" />
  </Icon>
);

export const PlayIcon = () => (
  <Icon fill="currentColor" stroke="none">
    <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z" />
  </Icon>
);

export const MoreIcon = () => (
  <Icon fill="currentColor" stroke="none">
    <circle cx={3.5} cy={8} r={1.25} />
    <circle cx={8} cy={8} r={1.25} />
    <circle cx={12.5} cy={8} r={1.25} />
  </Icon>
);

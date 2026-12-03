import type { ReactNode, SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

function strokeIcon(children: ReactNode, viewBox = "0 0 24 24", strokeWidth = 2) {
  return function Icon({ size = 18, ...props }: IconProps) {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox={viewBox}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        {children}
      </svg>
    );
  };
}

export const ArrowRightIcon = strokeIcon(<path d="M5 12h14M13 6l6 6-6 6" />);
export const ChevronLeftIcon = strokeIcon(<path d="M15 18l-6-6 6-6" />);
export const ChevronRightIcon = strokeIcon(<path d="M9 18l6-6-6-6" />);
export const CheckIcon = strokeIcon(<path d="M5 12l5 5L20 7" />);
export const CloseIcon = strokeIcon(<path d="M6 6l12 12M18 6L6 18" />);
export const MenuCloseIcon = strokeIcon(<path d="M2 2l12 12M14 2L2 14" />, "0 0 16 16", 1.6);
export const PrinterIcon = strokeIcon(<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z" />);
export const PinIcon = strokeIcon(
  <>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </>,
);
export const ClockIcon = strokeIcon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>,
);
export const PhoneIcon = strokeIcon(
  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
);
export const MailIcon = strokeIcon(
  <>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 7l9 6 9-6" />
  </>,
);
export const StarOutlineIcon = strokeIcon(
  <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
);

export function MenuIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={(size * 14) / 20} viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" {...props}>
      <path d="M1 1h18M1 7h18M1 13h18" />
    </svg>
  );
}

export function StarIcon({ size = 12, ...props }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2l3 6.9 7.5.6-5.7 4.9 1.8 7.3L12 17.8 5.4 21.7l1.8-7.3L1.5 9.5 9 8.9z" />
    </svg>
  );
}

import type { SVGProps } from "react";

/** Minimal stroke icon set (24×24, 1.75 stroke) so the UI does not depend on emoji rendering. */
type P = SVGProps<SVGSVGElement> & { size?: number };

function I({
  size = 22,
  children,
  ...rest
}: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Icon = {
  phone: (p: P) => (
    <I {...p}>
      <path d="M5 3.5h3.2l1.6 4.2-2.2 1.4a11 11 0 0 0 7.3 7.3l1.4-2.2 4.2 1.6V19a1.8 1.8 0 0 1-2 1.8A16.5 16.5 0 0 1 3.2 5.5 1.8 1.8 0 0 1 5 3.5z" />
    </I>
  ),
  history: (p: P) => (
    <I {...p}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5" />
      <path d="M3.5 4v4.5H8M12 7.5V12l3 2" />
    </I>
  ),
  mail: (p: P) => (
    <I {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </I>
  ),
  calendar: (p: P) => (
    <I {...p}>
      <rect x="3" y="4.5" width="18" height="16" rx="3" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
    </I>
  ),
  search: (p: P) => (
    <I {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </I>
  ),
  folder: (p: P) => (
    <I {...p}>
      <path d="M3 7.5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </I>
  ),
  trending: (p: P) => (
    <I {...p}>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </I>
  ),
  users: (p: P) => (
    <I {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4.5-6.2" />
    </I>
  ),
  inbox: (p: P) => (
    <I {...p}>
      <path d="M3 13h5l1.5 2.5h5L16 13h5" />
      <path d="M5 5h14l2 8v6H3v-6z" />
    </I>
  ),
  stethoscope: (p: P) => (
    <I {...p}>
      <path d="M6 3v6a5 5 0 0 0 10 0V3" />
      <path d="M11 14v2.5a4.5 4.5 0 0 0 9 0V13" />
      <circle cx="20" cy="10.5" r="2" />
    </I>
  ),
  pen: (p: P) => (
    <I {...p}>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z" />
      <path d="M13.5 8.5l3 3" />
    </I>
  ),
  briefcase: (p: P) => (
    <I {...p}>
      <rect x="3" y="7.5" width="18" height="12.5" rx="2.5" />
      <path d="M9 7.5V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2.5M3 13h18" />
    </I>
  ),
  file: (p: P) => (
    <I {...p}>
      <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </I>
  ),
  chart: (p: P) => (
    <I {...p}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </I>
  ),
  alarm: (p: P) => (
    <I {...p}>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9v4l2.5 2M5 4 3 6M19 4l2 2" />
    </I>
  ),
  wrench: (p: P) => (
    <I {...p}>
      <path d="M14.5 6.5a4 4 0 0 0 5.2 5.2L13 18.4a2.1 2.1 0 0 1-3-3l6.7-6.7A4 4 0 0 0 14.5 6.5z" />
    </I>
  ),
  logout: (p: P) => (
    <I {...p}>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" />
    </I>
  ),
  key: (p: P) => (
    <I {...p}>
      <circle cx="8" cy="15" r="4" />
      <path d="m10.8 12.2 8.7-8.7M16 7l2.5 2.5M13.5 9.5 16 12" />
    </I>
  ),
  chevronsLeft: (p: P) => (
    <I {...p}>
      <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" />
    </I>
  ),
  chevronsRight: (p: P) => (
    <I {...p}>
      <path d="m13 17 5-5-5-5M6 17l5-5-5-5" />
    </I>
  ),
  clipboard: (p: P) => (
    <I {...p}>
      <rect x="5" y="4.5" width="14" height="17" rx="2.5" />
      <path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h3" />
    </I>
  ),
  chevronLeft: (p: P) => (
    <I {...p}>
      <path d="m15 6-6 6 6 6" />
    </I>
  ),
  chevronRight: (p: P) => (
    <I {...p}>
      <path d="m9 6 6 6-6 6" />
    </I>
  ),
  chevronDown: (p: P) => (
    <I {...p}>
      <path d="m6 9 6 6 6-6" />
    </I>
  ),
  check: (p: P) => (
    <I {...p}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </I>
  ),
  plus: (p: P) => (
    <I {...p}>
      <path d="M12 5v14M5 12h14" />
    </I>
  ),
  mapPin: (p: P) => (
    <I {...p}>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </I>
  ),
  filter: (p: P) => (
    <I {...p}>
      <path d="M4 6h16M7 12h10M10 18h4" />
    </I>
  ),
  /** Google Gemini–style sparkle (saturated 4-color mark). */
  gemini: ({ size = 22, ...rest }: P) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...rest}>
      <path fill="#1967D2" d="M12 2 14.5 10.2H12L9.5 7.8 12 2Z" />
      <path fill="#9C27FF" d="M22 12 13.8 14.5V12l2.4-2.2L22 12Z" />
      <path fill="#EA4335" d="M12 22 9.5 13.8H12l2.5 2.4L12 22Z" />
      <path fill="#F9A825" d="M2 12l8.2-2.5V12L7.8 14.2 2 12Z" />
    </svg>
  ),
  moreVertical: (p: P) => (
    <I {...p}>
      <circle cx="12" cy="5.5" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18.5" r="1.25" fill="currentColor" stroke="none" />
    </I>
  ),
  trash: (p: P) => (
    <I {...p}>
      <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </I>
  ),
  x: (p: P) => (
    <I {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </I>
  ),
  eye: (p: P) => (
    <I {...p}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </I>
  ),
  eyeOff: (p: P) => (
    <I {...p}>
      <path d="M3 3l18 18M10.5 10.7A3 3 0 0 0 12 15a3 3 0 0 0 2.2-4.3M9.2 9.2A10 10 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 4.8-1.2M14.8 14.8A10 10 0 0 0 22 12s-3.5-7-10-7a9.8 9.8 0 0 0-2.4.6" />
    </I>
  ),
};

export type IconName = keyof typeof Icon;

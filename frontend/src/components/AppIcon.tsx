import { ReactElement } from "react";

type IconName =
  | "dashboard"
  | "students"
  | "courses"
  | "enrollments"
  | "reports"
  | "attendance"
  | "notifications"
  | "fees"
  | "transactions"
  | "logout"
  | "chevronLeft"
  | "chevronRight"
  | "user"
  | "trash";

interface AppIconProps {
  name: IconName;
  className?: string;
}

export function AppIcon({ name, className }: AppIconProps): ReactElement {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const
  };

  const icons: Record<IconName, ReactElement> = {
    dashboard: (
      <svg viewBox="0 0 24 24" {...common}><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>
    ),
    students: (
      <svg viewBox="0 0 24 24" {...common}><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><circle cx="17" cy="9" r="2.5" /><path d="M14 20a5.5 5.5 0 0 1 7 0" /></svg>
    ),
    courses: (
      <svg viewBox="0 0 24 24" {...common}><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H21v16H5.5A2.5 2.5 0 0 0 3 21z" /><path d="M3 5.5A2.5 2.5 0 0 1 5.5 8H21" /></svg>
    ),
    enrollments: (
      <svg viewBox="0 0 24 24" {...common}><path d="m3 12 9-8 9 8" /><path d="M5 10v9h14v-9" /><path d="M9 15h6" /></svg>
    ),
    reports: (
      <svg viewBox="0 0 24 24" {...common}><path d="M4 20V8" /><path d="M10 20V4" /><path d="M16 20v-6" /><path d="M22 20H2" /></svg>
    ),
    attendance: (
      <svg viewBox="0 0 24 24" {...common}><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M7 12l3 3 7-7" /></svg>
    ),
    notifications: (
      <svg viewBox="0 0 24 24" {...common}><path d="M15 17H5l2-2v-4a5 5 0 1 1 10 0v4l2 2z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
    ),
    fees: (
      <svg viewBox="0 0 24 24" {...common}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /><circle cx="12" cy="14" r="2" /></svg>
    ),
    transactions: (
      <svg viewBox="0 0 24 24" {...common}><path d="M4 7h11" /><path d="m11 4 3 3-3 3" /><path d="M20 17H9" /><path d="m13 14-3 3 3 3" /></svg>
    ),
    logout: (
      <svg viewBox="0 0 24 24" {...common}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
    ),
    chevronLeft: (
      <svg viewBox="0 0 24 24" {...common}><path d="m15 18-6-6 6-6" /></svg>
    ),
    chevronRight: (
      <svg viewBox="0 0 24 24" {...common}><path d="m9 18 6-6-6-6" /></svg>
    ),
    user: (
      <svg viewBox="0 0 24 24" {...common}><circle cx="12" cy="8" r="4" /><path d="M4 20a8 8 0 0 1 16 0" /></svg>
    ),
    trash: (
      <svg viewBox="0 0 24 24" {...common}><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></svg>
    )
  };

  return <span className={className}>{icons[name]}</span>;
}

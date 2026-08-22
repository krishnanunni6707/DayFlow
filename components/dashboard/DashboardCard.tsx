import React from "react";
import Link from "next/link";

// ---------------------------------------------------------------------------
// DashboardCard Props
// ---------------------------------------------------------------------------
// STABLE — teammates will use these props to place widgets in the shell.
// Do not rename or remove existing props; add new ones at the end only.

export interface DashboardCardTrend {
  /** Numeric change value (absolute or percentage — consumer decides label) */
  value: number;
  /** Human-readable label, e.g. "vs last month" or "since yesterday" */
  label: string;
  direction: "up" | "down" | "neutral";
}

export interface DashboardCardProps {
  // ── Content ───────────────────────────────────────────────────────────────
  /** Card heading */
  title: string;
  /** Primary metric value displayed prominently */
  value?: string | number;
  /** Secondary line below the value */
  subtitle?: string;
  /** Optional icon rendered in the top-right corner of the card */
  icon?: React.ReactNode;
  /** Optional trend indicator below the value */
  trend?: DashboardCardTrend;
  /**
   * Status badge colour.
   * - success → green (Present, Approved)
   * - warning → amber (Pending, Half-day)
   * - error   → red   (Absent, Rejected)
   * - neutral → gray  (Leave, Unknown)
   */
  status?: "success" | "warning" | "error" | "neutral";
  /** Text shown inside the status badge (falls back to the status key) */
  statusLabel?: string;

  // ── Behaviour ─────────────────────────────────────────────────────────────
  /**
   * When provided, wraps the entire card in a Next.js Link.
   * Takes priority over `onClick`.
   */
  href?: string;
  /** Click handler (ignored when `href` is set) */
  onClick?: () => void;

  // ── Customisation ─────────────────────────────────────────────────────────
  className?: string;
  /**
   * When true the card renders a skeleton shimmer placeholder.
   * Use while data is loading.
   */
  loading?: boolean;
  /**
   * Replace the entire card body with custom content.
   * title, value, subtitle, trend, and status badge are NOT rendered
   * when children are present (header icon is still shown).
   */
  children?: React.ReactNode;
}

// ---------------------------------------------------------------------------
// Status helpers
// ---------------------------------------------------------------------------

const STATUS_CLASSES: Record<NonNullable<DashboardCardProps["status"]>, string> = {
  success: "bg-green-50 text-green-700 border-green-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  error:   "bg-red-50   text-red-700   border-red-200",
  neutral: "bg-gray-50  text-gray-600  border-gray-200",
};

const STATUS_DOT_CLASSES: Record<NonNullable<DashboardCardProps["status"]>, string> = {
  success: "bg-green-500",
  warning: "bg-amber-500",
  error:   "bg-red-500",
  neutral: "bg-gray-400",
};

const TREND_CLASSES = {
  up:      "text-green-600",
  down:    "text-red-500",
  neutral: "text-muted-foreground",
};

// ---------------------------------------------------------------------------
// Skeleton variant
// ---------------------------------------------------------------------------
function CardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={[
        "rounded-xl border border-border bg-card p-5 flex flex-col gap-3 overflow-hidden",
        className,
      ].join(" ")}
      aria-busy="true"
      aria-label="Loading…"
    >
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 rounded skeleton-shimmer" />
        <div className="h-8 w-8 rounded-lg skeleton-shimmer" />
      </div>
      <div className="h-8 w-16 rounded skeleton-shimmer" />
      <div className="h-3 w-32 rounded skeleton-shimmer" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// DashboardCard
// ---------------------------------------------------------------------------
/**
 * Generic dashboard metric card. Used everywhere across all four modules.
 *
 * **Basic usage**
 * ```tsx
 * <DashboardCard
 *   title="Attendance"
 *   value="22 / 23"
 *   subtitle="Days present this month"
 *   status="success"
 *   statusLabel="On track"
 *   href="/dashboard/employee/attendance"
 * />
 * ```
 *
 * **Loading state**
 * ```tsx
 * <DashboardCard title="Attendance" loading />
 * ```
 *
 * **Custom body**
 * ```tsx
 * <DashboardCard title="Quick Stats" icon={<ChartIcon />}>
 *   <MyCustomChart />
 * </DashboardCard>
 * ```
 */
export function DashboardCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  status,
  statusLabel,
  href,
  onClick,
  className = "",
  loading = false,
  children,
}: DashboardCardProps) {
  if (loading) return <CardSkeleton className={className} />;

  const cardClasses = [
    "group rounded-xl border border-border bg-card p-5 flex flex-col gap-3 shadow-sm transition-shadow",
    href || onClick
      ? "cursor-pointer hover:shadow-md hover:border-primary/30"
      : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const inner = (
    <>
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground leading-none">
          {title}
        </p>
        {icon && (
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent text-accent-foreground shrink-0">
            {icon}
          </div>
        )}
      </div>

      {/* Custom children override */}
      {children ? (
        <div>{children}</div>
      ) : (
        <>
          {/* Value */}
          {value !== undefined && (
            <p className="text-2xl font-bold text-foreground tracking-tight leading-none">
              {value}
            </p>
          )}

          {/* Subtitle */}
          {subtitle && (
            <p className="text-xs text-muted-foreground leading-snug">{subtitle}</p>
          )}

          {/* Trend */}
          {trend && (
            <div className={`flex items-center gap-1 text-xs ${TREND_CLASSES[trend.direction]}`}>
              {trend.direction === "up" && (
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
                </svg>
              )}
              {trend.direction === "down" && (
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3" />
                </svg>
              )}
              <span>
                {trend.value > 0 && "+"}
                {trend.value} {trend.label}
              </span>
            </div>
          )}

          {/* Status badge */}
          {status && (
            <div className="flex items-center gap-1.5 mt-auto pt-1">
              <span
                className={[
                  "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border",
                  STATUS_CLASSES[status],
                ].join(" ")}
              >
                <span
                  className={["w-1.5 h-1.5 rounded-full shrink-0", STATUS_DOT_CLASSES[status]].join(" ")}
                  aria-hidden="true"
                />
                {statusLabel ?? status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </div>
          )}
        </>
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cardClasses}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${cardClasses} text-left w-full`}>
        {inner}
      </button>
    );
  }

  return <div className={cardClasses}>{inner}</div>;
}

export default DashboardCard;

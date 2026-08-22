import React from "react";
import type { ActivityFeedItem, ActivityType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Icon helpers per activity type
// ---------------------------------------------------------------------------

function getActivityIcon(type: ActivityType) {
  const base = "w-4 h-4";
  switch (type) {
    case "attendance_check_in":
      return (
        <svg className={base} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
        </svg>
      );
    case "attendance_check_out":
      return (
        <svg className={base} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
        </svg>
      );
    case "leave_request":
      return (
        <svg className={base} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5" />
        </svg>
      );
    case "leave_approved":
      return (
        <svg className={base} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "leave_rejected":
      return (
        <svg className={base} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "payroll_processed":
      return (
        <svg className={base} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75" />
        </svg>
      );
    default:
      return (
        <svg className={base} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
        </svg>
      );
  }
}

const ICON_BG: Partial<Record<ActivityType, string>> = {
  attendance_check_in:  "bg-green-100 text-green-600",
  attendance_check_out: "bg-slate-100 text-slate-500",
  leave_request:        "bg-amber-100 text-amber-600",
  leave_approved:       "bg-green-100 text-green-600",
  leave_rejected:       "bg-red-100   text-red-600",
  payroll_processed:    "bg-indigo-100 text-indigo-600",
};

function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1)  return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)   return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1)   return "Yesterday";
  if (days < 7)     return `${days}d ago`;
  return new Date(isoString).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

// ---------------------------------------------------------------------------
// Skeleton loaders
// ---------------------------------------------------------------------------
function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading activity">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2">
          <div className="w-8 h-8 rounded-full skeleton-shimmer shrink-0" />
          <div className="flex-1 flex flex-col gap-1.5">
            <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
            <div className="h-3 w-1/3 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ActivityFeed Props & Component
// ---------------------------------------------------------------------------

export interface ActivityFeedProps {
  items: ActivityFeedItem[];
  loading?: boolean;
  /** Max items to show (default: all) */
  limit?: number;
  /** Shown when items is empty and not loading */
  emptyMessage?: string;
}

/**
 * Scrollable activity feed used on the employee dashboard.
 *
 * Usage:
 * ```tsx
 * <ActivityFeed items={recentActivity} loading={isLoading} limit={8} />
 * ```
 */
export function ActivityFeed({
  items,
  loading = false,
  limit,
  emptyMessage = "No recent activity to show.",
}: ActivityFeedProps) {
  if (loading) return <FeedSkeleton />;

  const displayed = limit ? items.slice(0, limit) : items;

  if (displayed.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <svg className="w-8 h-8 text-muted-foreground/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <ol className="flex flex-col divide-y divide-border">
      {displayed.map((item) => (
        <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          {/* Icon */}
          <div
            className={[
              "flex items-center justify-center w-8 h-8 rounded-full shrink-0 mt-0.5",
              ICON_BG[item.type] ?? "bg-muted text-muted-foreground",
            ].join(" ")}
          >
            {getActivityIcon(item.type)}
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-foreground leading-snug">{item.description}</p>
            <time
              dateTime={item.timestamp}
              className="text-xs text-muted-foreground"
            >
              {formatRelativeTime(item.timestamp)}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default ActivityFeed;

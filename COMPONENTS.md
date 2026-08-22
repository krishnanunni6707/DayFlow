# Dayflow HRMS — Shared Component Reference

> **Read this before building your module.** Member 1 has set up the shell, auth, and shared components. Your pages render _inside_ `DashboardShell`.

---

## Quick start for Members 2–4

```tsx
// Your page (e.g. app/dashboard/employee/attendance/page.tsx)
import { DashboardShell, DashboardCard } from '@/components/dashboard';
import type { UserProfile } from '@/lib/types';

export default async function AttendancePage() {
  // 1. Get the user's profile (same pattern as other pages)
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  const profile = await prisma.profile.findUnique({ where: { id: user!.id } });
  // ... map to UserProfile ...

  return (
    <DashboardShell role="employee" profile={profile} pageTitle="Attendance">
      {/* Your content goes here */}
      <DashboardCard title="Days Present" value={22} status="success" />
    </DashboardShell>
  );
}
```

---

## DashboardShell Props (stable)

| Prop | Type | Required | Description |
|---|---|---|---|
| `role` | `'employee' \| 'admin'` | ✅ | Controls sidebar nav |
| `profile` | `UserProfile` | ✅ | Logged-in user — shown in header |
| `children` | `ReactNode` | ✅ | Your page content |
| `pageTitle` | `string` | — | Text in the sticky header |

---

## DashboardCard Props (stable)

| Prop | Type | Description |
|---|---|---|
| `title` | `string` | Card heading (required) |
| `value` | `string \| number` | Primary metric |
| `subtitle` | `string` | Secondary line |
| `icon` | `ReactNode` | Top-right icon in accent box |
| `status` | `'success' \| 'warning' \| 'error' \| 'neutral'` | Status badge colour |
| `statusLabel` | `string` | Badge text |
| `trend` | `{ value, label, direction }` | Trend arrow + copy |
| `href` | `string` | Makes card a link |
| `onClick` | `() => void` | Click handler |
| `loading` | `boolean` | Shows skeleton when `true` |
| `children` | `ReactNode` | Custom card body |

---

## Types (import from `@/lib/types`)

```ts
import type { UserProfile, DashboardSummary, ActivityFeedItem } from '@/lib/types';
```

Key types your modules will use:
- `UserProfile` — the `profiles` table shape
- `DashboardSummary` — response from `GET /api/dashboard/summary`
- `AdminEmployeeListResponse` — response from `GET /api/admin/employees`
- `ActivityFeedItem` — activity feed entry

---

## API Routes

| Method | URL | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Public | Create account |
| `POST` | `/api/auth/login` | Public | Session + redirect |
| `GET` | `/api/dashboard/summary` | Employee | Profile + placeholder data |
| `GET` | `/api/admin/employees?search=&page=&limit=` | Admin only | Employee list |

---

## Sidebar nav links by role

**Employee:** Dashboard · My Profile · Attendance · Leave · Payroll  
**Admin:** Dashboard · Employees · Attendance · Leave · Payroll · Reports · Settings

Add your page's link by extending `EMPLOYEE_NAV` or `ADMIN_NAV` in  
[`components/dashboard/Sidebar.tsx`](./components/dashboard/Sidebar.tsx).

---

## Theme tokens

| Purpose | Token |
|---|---|
| Accent (indigo) | `text-primary` / `bg-primary` |
| Success (green) | `status="success"` on DashboardCard |
| Warning (amber) | `status="warning"` |
| Error (red) | `status="error"` |
| Neutral (gray) | `status="neutral"` |
| Card background | `bg-card` / `border-border` / `rounded-xl` |

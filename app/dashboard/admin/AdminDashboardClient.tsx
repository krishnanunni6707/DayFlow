"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import type { UserProfile } from "@/lib/types";

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------
function SearchIcon() {
  return (
    <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Status badge
// ---------------------------------------------------------------------------
const STATUS_STYLES = {
  present:  "bg-green-50 text-green-700 border border-green-200",
  absent:   "bg-red-50   text-red-700   border border-red-200",
  on_leave: "bg-gray-50  text-gray-600  border border-gray-200",
  pending:  "bg-amber-50 text-amber-700 border border-amber-200",
};

type RowStatus = keyof typeof STATUS_STYLES;

function StatusBadge({ status }: { status: RowStatus }) {
  const labels: Record<RowStatus, string> = {
    present:  "Present",
    absent:   "Absent",
    on_leave: "On Leave",
    pending:  "Pending",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status]}`}>
      {labels[status]}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Employee row component
// ---------------------------------------------------------------------------
function EmployeeRow({ emp }: { emp: UserProfile }) {
  const initials = (emp.full_name ?? emp.email)
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  // Deterministic mock status — in production this comes from the attendance table
  const statuses: RowStatus[] = ["present", "absent", "on_leave", "pending"];
  const status = statuses[emp.employee_id.charCodeAt(emp.employee_id.length - 1) % 4];

  return (
    <tr className="border-b border-border hover:bg-muted/30 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-semibold shrink-0">
            {initials}
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{emp.full_name ?? "—"}</p>
            <p className="text-xs text-muted-foreground">{emp.email}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-muted-foreground">{emp.employee_id}</td>
      <td className="px-4 py-3 text-sm text-muted-foreground">{emp.department ?? "—"}</td>
      <td className="px-4 py-3 text-sm text-muted-foreground">{emp.job_title ?? "—"}</td>
      <td className="px-4 py-3">
        <StatusBadge status={status} />
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// Admin Dashboard (client component — fetches data client-side)
// ---------------------------------------------------------------------------
export default function AdminDashboardClient({ adminProfile }: { adminProfile: UserProfile }) {
  const router = useRouter();
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchEmployees = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (q) params.set("search", q);
      const res = await fetch(`/api/admin/employees?${params}`);
      if (res.status === 403) {
        router.push("/dashboard/employee");
        return;
      }
      const data = await res.json();
      if (data.success) {
        setEmployees(data.data.employees);
        setTotal(data.data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchEmployees(debouncedSearch);
  }, [debouncedSearch, fetchEmployees]);

  // Summary widget counts derived from employee list
  const presentCount = employees.filter((_, i) => {
    const statuses = ["present", "absent", "on_leave", "pending"] as const;
    const emp = employees[i];
    return statuses[emp.employee_id.charCodeAt(emp.employee_id.length - 1) % 4] === "present";
  }).length;

  const onLeaveCount = employees.filter((_, i) => {
    const statuses = ["present", "absent", "on_leave", "pending"] as const;
    const emp = employees[i];
    return statuses[emp.employee_id.charCodeAt(emp.employee_id.length - 1) % 4] === "on_leave";
  }).length;

  const pendingCount = employees.filter((_, i) => {
    const statuses = ["present", "absent", "on_leave", "pending"] as const;
    const emp = employees[i];
    return statuses[emp.employee_id.charCodeAt(emp.employee_id.length - 1) % 4] === "pending";
  }).length;

  return (
    <>
      {/* Welcome */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground">
          Admin Overview
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Welcome, {adminProfile.full_name ?? adminProfile.email}
        </p>
      </div>

      {/* Summary widgets */}
      <section aria-labelledby="summary-heading">
        <h3 id="summary-heading" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Today at a Glance
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <DashboardCard
            title="Total Employees"
            value={loading ? "—" : total}
            subtitle="Registered in system"
            loading={loading && total === 0}
            status="neutral"
            statusLabel="All roles"
          />
          <DashboardCard
            title="Present Today"
            value={loading ? "—" : presentCount}
            subtitle="Checked in"
            loading={loading && total === 0}
            status="success"
            statusLabel="On-site"
          />
          <DashboardCard
            title="On Leave"
            value={loading ? "—" : onLeaveCount}
            subtitle="Approved leave today"
            loading={loading && total === 0}
            status="neutral"
            statusLabel="Leave"
          />
          <DashboardCard
            title="Pending Approvals"
            value={loading ? "—" : pendingCount}
            subtitle="Awaiting review"
            loading={loading && total === 0}
            status={pendingCount > 0 ? "warning" : "neutral"}
            statusLabel={pendingCount > 0 ? "Action needed" : "All clear"}
          />
        </div>
      </section>

      {/* Employee list */}
      <section aria-labelledby="employee-list-heading" className="bg-card border border-border rounded-xl overflow-hidden">
        {/* Table header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-border">
          <h3 id="employee-list-heading" className="text-sm font-semibold text-foreground">
            Employees
            {!loading && (
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                ({total} total)
              </span>
            )}
          </h3>

          {/* Search */}
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2">
              <SearchIcon />
            </span>
            <input
              id="employee-search"
              type="search"
              placeholder="Search by name, ID, department…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 w-64 rounded-md border border-input bg-transparent pl-8 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col divide-y divide-border">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-3">
                  <div className="w-8 h-8 rounded-full skeleton-shimmer shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="h-3.5 w-36 rounded skeleton-shimmer" />
                    <div className="h-3 w-24 rounded skeleton-shimmer" />
                  </div>
                  <div className="h-3 w-20 rounded skeleton-shimmer" />
                  <div className="h-3 w-24 rounded skeleton-shimmer" />
                  <div className="h-5 w-16 rounded-full skeleton-shimmer" />
                </div>
              ))}
            </div>
          ) : employees.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <svg className="w-8 h-8 text-muted-foreground/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
              </svg>
              <p className="text-sm text-muted-foreground">
                {search ? `No employees match "${search}"` : "No employees found."}
              </p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Employee ID</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Department</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Job Title</th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <EmployeeRow key={emp.id} emp={emp} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}

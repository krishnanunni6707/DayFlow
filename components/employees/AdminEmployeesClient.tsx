"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { UserProfile, UserRole } from "@/lib/types";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface AdminEmployeesClientProps {
  initialEmployees: UserProfile[];
  adminProfile: UserProfile;
}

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

function UserPlusIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v6m3-3h-6m-1.5-4.5a3 3 0 11-6 0 3 3 0 016 0zM4 19.5a7.5 7.5 0 0115 0" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  );
}

function TableViewIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  );
}

function GridViewIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
export default function AdminEmployeesClient({
  initialEmployees,
  adminProfile,
}: AdminEmployeesClientProps) {
  const router = useRouter();
  const [employees, setEmployees] = useState<UserProfile[]>(initialEmployees);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<UserProfile | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // New employee form state
  const [addForm, setAddForm] = useState({
    employee_id: `EMP-${(employees.length + 1).toString().padStart(3, "0")}`,
    full_name: "",
    email: "",
    password: "Password123!",
    role: "employee" as UserRole,
    department: "Engineering",
    job_title: "Software Engineer",
    phone: "",
    address: "",
    date_joined: new Date().toISOString().split("T")[0],
    base_salary: 50000,
  });

  // Edit employee form state
  const [editForm, setEditForm] = useState({
    full_name: "",
    role: "employee" as UserRole,
    department: "",
    job_title: "",
    phone: "",
    address: "",
    date_joined: "",
  });

  // Departments list derived from employees
  const departments = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [employees]);

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        (emp.full_name && emp.full_name.toLowerCase().includes(q)) ||
        (emp.employee_id && emp.employee_id.toLowerCase().includes(q)) ||
        (emp.email && emp.email.toLowerCase().includes(q)) ||
        (emp.department && emp.department.toLowerCase().includes(q)) ||
        (emp.job_title && emp.job_title.toLowerCase().includes(q));

      const matchesDept =
        departmentFilter === "all" ||
        (emp.department && emp.department.toLowerCase() === departmentFilter.toLowerCase());

      const matchesRole =
        roleFilter === "all" || emp.role === roleFilter;

      return matchesSearch && matchesDept && matchesRole;
    });
  }, [employees, search, departmentFilter, roleFilter]);

  // Summary counts
  const totalEmployees = employees.length;
  const adminCount = employees.filter((e) => e.role === "admin").length;
  const standardEmployeeCount = employees.filter((e) => e.role === "employee").length;
  const activeDeptsCount = departments.length;

  // ── Handlers ─────────────────────────────────────────────────────────────
  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!addForm.full_name || !addForm.email || !addForm.employee_id) {
      toast.error("Please fill in required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create employee.");
      }

      toast.success("Employee successfully added!");
      if (data.data?.user) {
        setEmployees((prev) => [data.data.user, ...prev]);
      }
      setIsAddOpen(false);
      // Reset form
      setAddForm({
        employee_id: `EMP-${(employees.length + 2).toString().padStart(3, "0")}`,
        full_name: "",
        email: "",
        password: "Password123!",
        role: "employee",
        department: "Engineering",
        job_title: "Software Engineer",
        phone: "",
        address: "",
        date_joined: new Date().toISOString().split("T")[0],
        base_salary: 50000,
      });
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to add employee.");
    } finally {
      setSubmitting(false);
    }
  }

  function openEditModal(emp: UserProfile) {
    setSelectedEmp(emp);
    setEditForm({
      full_name: emp.full_name || "",
      role: emp.role,
      department: emp.department || "",
      job_title: emp.job_title || "",
      phone: emp.phone || "",
      address: emp.address || "",
      date_joined: emp.date_joined ? emp.date_joined.split("T")[0] : "",
    });
    setIsEditOpen(true);
  }

  async function handleEditEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEmp) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/profile/${selectedEmp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update employee.");
      }

      toast.success("Employee profile updated!");
      setEmployees((prev) =>
        prev.map((e) => (e.id === selectedEmp.id ? { ...e, ...data.data } : e))
      );
      setIsEditOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update employee.");
    } finally {
      setSubmitting(false);
    }
  }

  function openDeleteModal(emp: UserProfile) {
    if (emp.id === adminProfile.id) {
      toast.error("You cannot delete your own admin account.");
      return;
    }
    setSelectedEmp(emp);
    setIsDeleteOpen(true);
  }

  async function handleDeleteEmployee() {
    if (!selectedEmp) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/employees?id=${selectedEmp.id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to remove employee.");
      }

      toast.success("Employee record removed.");
      setEmployees((prev) => prev.filter((e) => e.id !== selectedEmp.id));
      setIsDeleteOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete employee.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleExportCSV() {
    if (employees.length === 0) {
      toast.error("No employees to export.");
      return;
    }

    const headers = ["Employee ID", "Full Name", "Email", "Role", "Department", "Job Title", "Phone", "Date Joined"];
    const rows = employees.map((e) => [
      `"${e.employee_id}"`,
      `"${e.full_name || ""}"`,
      `"${e.email}"`,
      `"${e.role}"`,
      `"${e.department || ""}"`,
      `"${e.job_title || ""}"`,
      `"${e.phone || ""}"`,
      `"${e.date_joined || ""}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Dayflow_Employees_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Employee directory downloaded as CSV.");
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Metrics */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">Staff & Employee Directory</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage organization members, assign roles, view logs, and configure profiles.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1.5">
              <DownloadIcon />
              Export CSV
            </Button>
            <Button size="sm" onClick={() => setIsAddOpen(true)} className="gap-1.5 shadow-sm">
              <UserPlusIcon />
              Add Employee
            </Button>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <DashboardCard
          title="Total Workforce"
          value={totalEmployees}
          subtitle="Registered staff accounts"
          status="neutral"
          statusLabel="All Active"
        />
        <DashboardCard
          title="Departments"
          value={activeDeptsCount || 1}
          subtitle="Operating business units"
          status="success"
          statusLabel="Active"
        />
        <DashboardCard
          title="Standard Employees"
          value={standardEmployeeCount}
          subtitle="Individual contributors"
          status="neutral"
          statusLabel="Employees"
        />
        <DashboardCard
          title="System Admins"
          value={adminCount}
          subtitle="Full HR administration"
          status="warning"
          statusLabel="Admin Role"
        />
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1 max-w-md">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">
              <SearchIcon />
            </span>
            <Input
              type="search"
              placeholder="Search by name, ID, department, job title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>

          {/* Filters and View Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Department selector */}
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {/* Role selector */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="all">All Roles</option>
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
            </select>

            {/* View switcher */}
            <div className="flex items-center rounded-md border border-input p-0.5 bg-muted/40">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded text-xs transition-colors ${
                  viewMode === "table" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
                title="Table View"
              >
                <TableViewIcon />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded text-xs transition-colors ${
                  viewMode === "grid" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
                title="Grid Cards View"
              >
                <GridViewIcon />
              </button>
            </div>
          </div>
        </div>

        {/* Results indicator */}
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
          <span>
            Showing <strong className="text-foreground">{filteredEmployees.length}</strong> of{" "}
            <strong className="text-foreground">{employees.length}</strong> employees
          </span>
          {(search || departmentFilter !== "all" || roleFilter !== "all") && (
            <button
              onClick={() => {
                setSearch("");
                setDepartmentFilter("all");
                setRoleFilter("all");
              }}
              className="text-primary hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area: Table vs Grid */}
      {filteredEmployees.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
            <SearchIcon />
          </div>
          <h3 className="text-base font-semibold text-foreground">No employees found</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            {search
              ? `No results match "${search}". Try adjusting your keywords or active filters.`
              : "No employees registered yet. Click 'Add Employee' to create the first record."}
          </p>
          {search && (
            <Button variant="outline" size="sm" onClick={() => setSearch("")}>
              Clear Search
            </Button>
          )}
        </div>
      ) : viewMode === "table" ? (
        /* TABLE VIEW */
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-72">Employee</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Job Title</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.map((emp) => {
                  const initials = (emp.full_name ?? emp.email)
                    .split(" ")
                    .slice(0, 2)
                    .map((s) => s[0]?.toUpperCase() ?? "")
                    .join("");

                  return (
                    <TableRow key={emp.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 text-primary font-semibold text-xs border border-primary/20 shrink-0">
                            {initials || "U"}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/profile/${emp.id}`}
                              className="font-medium text-foreground hover:text-primary transition-colors text-sm hover:underline block truncate"
                            >
                              {emp.full_name || "—"}
                            </Link>
                            <span className="text-xs text-muted-foreground block truncate">{emp.email}</span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="font-mono text-xs text-muted-foreground font-medium">
                        {emp.employee_id}
                      </TableCell>

                      <TableCell>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-foreground">
                          {emp.department || "General"}
                        </span>
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {emp.job_title || "Team Member"}
                      </TableCell>

                      <TableCell>
                        <Badge variant={emp.role === "admin" ? "default" : "secondary"} className="capitalize text-xs">
                          {emp.role}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {emp.date_joined ? new Date(emp.date_joined).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/profile/${emp.id}`}
                            className={buttonVariants({ variant: "outline", size: "sm" }) + " h-8 text-xs px-2.5"}
                            title="View full profile"
                          >
                            Profile
                          </Link>
                          <Link
                            href={`/attendance/${emp.id}`}
                            className={buttonVariants({ variant: "ghost", size: "sm" }) + " h-8 text-xs px-2.5 text-muted-foreground hover:text-foreground"}
                            title="View attendance record"
                          >
                            Attendance
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(emp)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                            title="Edit employee"
                          >
                            <EditIcon />
                          </Button>
                          {emp.id !== adminProfile.id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openDeleteModal(emp)}
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              title="Delete employee"
                            >
                              <TrashIcon />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEmployees.map((emp) => {
            const initials = (emp.full_name ?? emp.email)
              .split(" ")
              .slice(0, 2)
              .map((s) => s[0]?.toUpperCase() ?? "")
              .join("");

            return (
              <div
                key={emp.id}
                className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border border-primary/20 shrink-0">
                        {initials || "U"}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/profile/${emp.id}`}
                          className="font-semibold text-foreground hover:text-primary transition-colors text-base hover:underline block truncate"
                        >
                          {emp.full_name || "—"}
                        </Link>
                        <p className="text-xs text-muted-foreground truncate">{emp.job_title || "Team Member"}</p>
                      </div>
                    </div>
                    <Badge variant={emp.role === "admin" ? "default" : "secondary"} className="capitalize text-xs shrink-0">
                      {emp.role}
                    </Badge>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border space-y-1.5 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span>ID:</span>
                      <span className="font-mono font-medium text-foreground">{emp.employee_id}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Department:</span>
                      <span className="font-medium text-foreground">{emp.department || "General"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Email:</span>
                      <span className="text-foreground truncate max-w-[180px]">{emp.email}</span>
                    </div>
                    {emp.phone && (
                      <div className="flex items-center justify-between">
                        <span>Phone:</span>
                        <span className="text-foreground">{emp.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span>Joined:</span>
                      <span className="text-foreground">
                        {emp.date_joined ? new Date(emp.date_joined).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/profile/${emp.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" }) + " text-xs h-8 px-2.5"}
                    >
                      View Profile
                    </Link>
                    <Link
                      href={`/attendance/${emp.id}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" }) + " text-xs h-8 px-2.5 text-muted-foreground hover:text-foreground"}
                    >
                      Attendance
                    </Link>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(emp)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                    >
                      <EditIcon />
                    </Button>
                    {emp.id !== adminProfile.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteModal(emp)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <TrashIcon />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── ADD EMPLOYEE MODAL ──────────────────────────────────────────────── */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleAddEmployee}>
            <DialogHeader>
              <DialogTitle>Add New Employee</DialogTitle>
              <DialogDescription>
                Create a new staff record in the organization directory. An authentication account will be initialized.
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="add-id">Employee ID *</Label>
                <Input
                  id="add-id"
                  required
                  placeholder="e.g. EMP-004"
                  value={addForm.employee_id}
                  onChange={(e) => setAddForm({ ...addForm, employee_id: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-role">System Role</Label>
                <select
                  id="add-role"
                  value={addForm.role}
                  onChange={(e) => setAddForm({ ...addForm, role: e.target.value as UserRole })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="employee">Employee (Standard Access)</option>
                  <option value="admin">Admin (Full HR Access)</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="add-name">Full Name *</Label>
                <Input
                  id="add-name"
                  required
                  placeholder="e.g. Sarah Connor"
                  value={addForm.full_name}
                  onChange={(e) => setAddForm({ ...addForm, full_name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="add-email">Email Address *</Label>
                <Input
                  id="add-email"
                  type="email"
                  required
                  placeholder="e.g. sarah.connor@dayflow.dev"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-password">Temporary Password</Label>
                <Input
                  id="add-password"
                  type="password"
                  placeholder="Password123!"
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-date">Date Joined</Label>
                <Input
                  id="add-date"
                  type="date"
                  value={addForm.date_joined}
                  onChange={(e) => setAddForm({ ...addForm, date_joined: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-dept">Department</Label>
                <Input
                  id="add-dept"
                  placeholder="e.g. Engineering, Sales, HR"
                  value={addForm.department}
                  onChange={(e) => setAddForm({ ...addForm, department: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-title">Job Title</Label>
                <Input
                  id="add-title"
                  placeholder="e.g. Frontend Developer"
                  value={addForm.job_title}
                  onChange={(e) => setAddForm({ ...addForm, job_title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-phone">Phone Number</Label>
                <Input
                  id="add-phone"
                  placeholder="+1 (555) 019-2834"
                  value={addForm.phone}
                  onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-salary">Base Annual Salary ($)</Label>
                <Input
                  id="add-salary"
                  type="number"
                  placeholder="65000"
                  value={addForm.base_salary}
                  onChange={(e) => setAddForm({ ...addForm, base_salary: Number(e.target.value) })}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="add-address">Address</Label>
                <Input
                  id="add-address"
                  placeholder="123 Innovation Way, Tech Park, CA"
                  value={addForm.address}
                  onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Adding Employee…" : "Create Employee"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── EDIT EMPLOYEE MODAL ─────────────────────────────────────────────── */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleEditEmployee}>
            <DialogHeader>
              <DialogTitle>Edit Employee Details</DialogTitle>
              <DialogDescription>
                Update employee profile information and role assignments.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input
                  id="edit-name"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-role">Role</Label>
                  <select
                    id="edit-role"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserRole })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-dept">Department</Label>
                  <Input
                    id="edit-dept"
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-title">Job Title</Label>
                <Input
                  id="edit-title"
                  value={editForm.job_title}
                  onChange={(e) => setEditForm({ ...editForm, job_title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-phone">Phone</Label>
                  <Input
                    id="edit-phone"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-date">Date Joined</Label>
                  <Input
                    id="edit-date"
                    type="date"
                    value={editForm.date_joined}
                    onChange={(e) => setEditForm({ ...editForm, date_joined: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-address">Address</Label>
                <Input
                  id="edit-address"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── DELETE EMPLOYEE MODAL ───────────────────────────────────────────── */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Employee Removal</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{" "}
              <strong className="text-foreground">{selectedEmp?.full_name || selectedEmp?.email}</strong> (
              {selectedEmp?.employee_id})? This will delete the user account and associated profile records.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteEmployee} disabled={submitting}>
              {submitting ? "Deleting…" : "Yes, Remove Employee"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

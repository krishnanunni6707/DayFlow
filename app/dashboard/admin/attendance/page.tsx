import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById, getEmployeesList } from "@/lib/profiles";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Admin Attendance Management | Dayflow HRMS",
};

export default async function AdminAttendancePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const viewerProfile = await getProfileById(user.id);
  if (!viewerProfile) redirect("/verify-email");

  if (viewerProfile.role !== "admin") {
    redirect("/attendance");
  }

  const { employees } = await getEmployeesList("", 1, 100);

  return (
    <DashboardShell role="admin" profile={viewerProfile} pageTitle="Employee Attendance Overview">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Employee Attendance Management</h1>
          <p className="text-sm text-muted-foreground">Select an employee to view or edit their attendance log.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Employees ({employees.length})</CardTitle>
            <CardDescription>Click View Log to view and edit attendance records for any employee.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell className="font-semibold">{emp.employee_id}</TableCell>
                      <TableCell>{emp.full_name || "—"}</TableCell>
                      <TableCell>{emp.department || "—"}</TableCell>
                      <TableCell>{emp.job_title || "—"}</TableCell>
                      <TableCell className="capitalize">{emp.role}</TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`/attendance/${emp.id}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          View Log
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}

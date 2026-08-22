"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { UserProfile, AttendanceStatus, UserRole } from "@/lib/types";

interface AttendanceRecordItem {
  id: string;
  user_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: AttendanceStatus;
  created_at: string | null;
}

interface AttendanceClientViewProps {
  targetProfile: UserProfile;
  initialRecords: AttendanceRecordItem[];
  initialTodayRecord: AttendanceRecordItem | null;
  viewerRole: UserRole;
  isSelf: boolean;
}

export function AttendanceClientView({
  targetProfile,
  initialRecords,
  initialTodayRecord,
  viewerRole,
  isSelf,
}: AttendanceClientViewProps) {
  const [records, setRecords] = useState<AttendanceRecordItem[]>(initialRecords);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecordItem | null>(initialTodayRecord);
  const [isLoadingCheckIn, setIsLoadingCheckIn] = useState(false);
  const [isLoadingCheckOut, setIsLoadingCheckOut] = useState(false);
  const [updatingRowId, setUpdatingRowId] = useState<string | null>(null);

  const isAdmin = viewerRole === "admin";

  const handleCheckIn = async () => {
    setIsLoadingCheckIn(true);
    try {
      const res = await fetch("/api/attendance/checkin", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Check-in failed");
      }

      setTodayRecord(json.data);
      toast.success("Checked in successfully!");
      refreshAttendanceList();
    } catch (err) {
      toast.error((err as Error).message || "Failed to check in");
    } finally {
      setIsLoadingCheckIn(false);
    }
  };

  const handleCheckOut = async () => {
    setIsLoadingCheckOut(true);
    try {
      const res = await fetch("/api/attendance/checkout", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Check-out failed");
      }

      setTodayRecord(json.data);
      toast.success("Checked out successfully!");
      refreshAttendanceList();
    } catch (err) {
      toast.error((err as Error).message || "Failed to check out");
    } finally {
      setIsLoadingCheckOut(false);
    }
  };

  const refreshAttendanceList = async () => {
    try {
      const res = await fetch(`/api/attendance?employeeId=${targetProfile.id}&range=month`);
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setRecords(json.data);
      }
    } catch (err) {
      console.error("Failed to refresh attendance list:", err);
    }
  };

  const handleAdminStatusChange = async (date: string, newStatus: AttendanceStatus) => {
    setUpdatingRowId(date);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: targetProfile.id,
          date,
          status: newStatus,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to update attendance status");
      }

      toast.success(`Updated status to ${newStatus}`);
      refreshAttendanceList();
    } catch (err) {
      toast.error((err as Error).message || "Failed to update status");
    } finally {
      setUpdatingRowId(null);
    }
  };

  // KPI Calculations
  const presentCount = records.filter((r) => r.status === "present").length;
  const absentCount = records.filter((r) => r.status === "absent").length;
  const halfDayCount = records.filter((r) => r.status === "half_day").length;
  const leaveCount = records.filter((r) => r.status === "leave").length;

  const getStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case "present":
        return <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30">Present</Badge>;
      case "absent":
        return <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30">Absent</Badge>;
      case "half_day":
        return <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30">Half Day</Badge>;
      case "leave":
        return <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30">Leave</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTime = (isoString: string | null) => {
    if (!isoString) return "—";
    return new Date(isoString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Attendance Log — {targetProfile.full_name || targetProfile.employee_id}
          </h1>
          <p className="text-sm text-muted-foreground">
            {targetProfile.job_title || "Employee"} &middot; {targetProfile.department || "General"}
          </p>
        </div>
      </div>

      {/* Today's Check In / Out Card (for self or view) */}
      {isSelf && (
        <Card className="border border-border shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Today&apos;s Attendance</CardTitle>
                <CardDescription>
                  {new Date().toLocaleDateString(undefined, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </CardDescription>
              </div>
              <div>{getStatusBadge(todayRecord?.status || "absent")}</div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-2">
            <div className="flex items-center gap-8 w-full sm:w-auto">
              <div className="text-center sm:text-left">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Check In</span>
                <p className="text-xl font-bold text-foreground mt-0.5">
                  {formatTime(todayRecord?.check_in || null)}
                </p>
              </div>
              <div className="h-8 w-px bg-border hidden sm:block" />
              <div className="text-center sm:text-left">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Check Out</span>
                <p className="text-xl font-bold text-foreground mt-0.5">
                  {formatTime(todayRecord?.check_out || null)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <Button
                onClick={handleCheckIn}
                disabled={isLoadingCheckIn || !!todayRecord?.check_in}
                className="w-full sm:w-auto"
              >
                {isLoadingCheckIn
                  ? "Checking In..."
                  : todayRecord?.check_in
                  ? "Checked In"
                  : "Check In Now"}
              </Button>
              <Button
                onClick={handleCheckOut}
                disabled={isLoadingCheckOut || !todayRecord?.check_in || !!todayRecord?.check_out}
                variant="outline"
                className="w-full sm:w-auto"
              >
                {isLoadingCheckOut
                  ? "Checking Out..."
                  : todayRecord?.check_out
                  ? "Checked Out"
                  : "Check Out"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-xs font-semibold uppercase text-muted-foreground">Present Days</span>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{presentCount}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs font-semibold uppercase text-muted-foreground">Absent Days</span>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">{absentCount}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs font-semibold uppercase text-muted-foreground">Half-Days</span>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{halfDayCount}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs font-semibold uppercase text-muted-foreground">On Leave</span>
          <p className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">{leaveCount}</p>
        </Card>
      </div>

      {/* Attendance History Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Attendance Log (Last 30 Days)</CardTitle>
          <CardDescription>Comprehensive daily attendance and clock records.</CardDescription>
        </CardHeader>
        <CardContent>
          {records.length > 0 ? (
            <div className="rounded-md border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Check In</TableHead>
                    <TableHead>Check Out</TableHead>
                    <TableHead>Status</TableHead>
                    {isAdmin && <TableHead className="text-right">Admin Action</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">
                        {new Date(row.date).toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </TableCell>
                      <TableCell>{formatTime(row.check_in)}</TableCell>
                      <TableCell>{formatTime(row.check_out)}</TableCell>
                      <TableCell>{getStatusBadge(row.status)}</TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          <select
                            value={row.status}
                            disabled={updatingRowId === row.date}
                            onChange={(e) =>
                              handleAdminStatusChange(row.date, e.target.value as AttendanceStatus)
                            }
                            className="text-xs rounded border border-input bg-background px-2 py-1 shadow-sm"
                          >
                            <option value="present">Present</option>
                            <option value="absent">Absent</option>
                            <option value="half_day">Half Day</option>
                            <option value="leave">Leave</option>
                          </select>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground text-sm border border-dashed rounded-lg">
              No attendance records found for this period.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

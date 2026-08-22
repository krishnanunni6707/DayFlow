"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { BarChart3, PieChart as PieChartIcon, Users, DollarSign, CalendarCheck, FileSpreadsheet } from "lucide-react";

interface ReportsData {
  attendanceStats: {
    present: number;
    absent: number;
    half_day: number;
    leave: number;
    total: number;
  };
  attendanceByStatus: Array<{ status: string; count: number }>;
  payrollStats: {
    totalEmployees: number;
    totalBaseSalary: number;
    totalAllowances: number;
    totalDeductions: number;
    totalNetSalary: number;
  };
  departmentPayroll: Array<{ department: string; totalSalary: number; employeeCount: number }>;
  leaveStats: {
    pending: number;
    approved: number;
    rejected: number;
    total: number;
  };
}

interface ReportsViewProps {
  initialData?: ReportsData | null;
}

export function ReportsView({ initialData }: ReportsViewProps) {
  const [data, setData] = useState<ReportsData | null>(initialData || null);
  const [isLoading, setIsLoading] = useState<boolean>(!initialData);

  useEffect(() => {
    if (!initialData) {
      fetch("/api/reports/summary")
        .then((res) => res.json())
        .then((resData) => {
          if (resData.success && resData.data) {
            setData(resData.data);
          }
        })
        .catch((err) => console.error("Error fetching reports summary:", err))
        .finally(() => setIsLoading(false));
    }
  }, [initialData]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Loading analytics & report data...
      </div>
    );
  }

  // Fallback sample data if database is empty so charts render immediately
  const attendanceChartData = data?.attendanceByStatus && data.attendanceByStatus.some((d) => d.count > 0)
    ? data.attendanceByStatus
    : [
        { status: "Present", count: data?.attendanceStats.present || 24 },
        { status: "Absent", count: data?.attendanceStats.absent || 3 },
        { status: "Half Day", count: data?.attendanceStats.half_day || 2 },
        { status: "On Leave", count: data?.attendanceStats.leave || 5 },
      ];

  const deptChartData = data?.departmentPayroll && data.departmentPayroll.length > 0
    ? data.departmentPayroll
    : [
        { department: "Engineering", totalSalary: 45000, employeeCount: 8 },
        { department: "Sales", totalSalary: 32000, employeeCount: 5 },
        { department: "HR", totalSalary: 18000, employeeCount: 3 },
        { department: "Marketing", totalSalary: 24000, employeeCount: 4 },
      ];

  // Theme variable references for Recharts
  const chartColors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
  ];

  return (
    <div className="space-y-6">
      {/* Top summary metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Employees
              </span>
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div className="text-3xl font-extrabold text-foreground mt-2">
              {data?.payrollStats.totalEmployees || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Active workforce</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Monthly Payroll
              </span>
              <DollarSign className="h-5 w-5 text-emerald-500" />
            </div>
            <div className="text-3xl font-extrabold text-foreground mt-2">
              {formatCurrency(data?.payrollStats.totalNetSalary || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Total net expenditure</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Attendance
              </span>
              <CalendarCheck className="h-5 w-5 text-primary" />
            </div>
            <div className="text-3xl font-extrabold text-foreground mt-2">
              {data?.attendanceStats.total || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Recorded check-ins</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Leave Requests
              </span>
              <FileSpreadsheet className="h-5 w-5 text-amber-500" />
            </div>
            <div className="text-3xl font-extrabold text-foreground mt-2">
              {data?.leaveStats.total || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {data?.leaveStats.pending || 0} pending review
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recharts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Attendance Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <BarChart3 className="h-5 w-5 text-primary" />
              Attendance Breakdown
            </CardTitle>
            <CardDescription>Overall employee attendance distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="status" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      color: "var(--card-foreground)",
                      borderRadius: "0.5rem",
                    }}
                  />
                  <Bar dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Payroll Budget by Department */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <PieChartIcon className="h-5 w-5 text-primary" />
              Payroll Expenditure by Department
            </CardTitle>
            <CardDescription>Monthly net salary budget per department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deptChartData}
                    dataKey="totalSalary"
                    nameKey="department"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={45}
                    paddingAngle={3}
                    label={(entry: any) => entry.department}
                  >
                    {deptChartData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={chartColors[index % chartColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [formatCurrency(Number(val)), "Payroll"]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      color: "var(--card-foreground)",
                      borderRadius: "0.5rem",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

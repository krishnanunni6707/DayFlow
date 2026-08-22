"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Search, Edit3, DollarSign, Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import type { PayrollRecord } from "@/lib/payroll";

interface AdminPayrollTableProps {
  initialRecords: PayrollRecord[];
  onRefresh?: () => void;
}

export function AdminPayrollTable({ initialRecords, onRefresh }: AdminPayrollTableProps) {
  const [records, setRecords] = useState<PayrollRecord[]>(initialRecords);
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Edit dialog state
  const [editingRecord, setEditingRecord] = useState<PayrollRecord | null>(null);
  const [baseSalary, setBaseSalary] = useState<string>("");
  const [allowances, setAllowances] = useState<string>("");
  const [deductions, setDeductions] = useState<string>("");
  const [effectiveDate, setEffectiveDate] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Sync state if initialRecords changes
  if (initialRecords !== records && initialRecords.length !== records.length) {
    setRecords(initialRecords);
  }

  const handleOpenEdit = (record: PayrollRecord) => {
    setEditingRecord(record);
    setBaseSalary(String(record.base_salary));
    setAllowances(String(record.allowances));
    setDeductions(String(record.deductions));
    setEffectiveDate(record.effective_date || new Date().toISOString().split("T")[0]);
  };

  const handleSavePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;

    const baseNum = Number(baseSalary);
    const allowNum = Number(allowances || 0);
    const dedNum = Number(deductions || 0);

    if (isNaN(baseNum) || baseNum < 0) {
      toast.error("Base salary must be a non-negative number.");
      return;
    }
    if (isNaN(allowNum) || allowNum < 0) {
      toast.error("Allowances must be a non-negative number.");
      return;
    }
    if (isNaN(dedNum) || dedNum < 0) {
      toast.error("Deductions must be a non-negative number.");
      return;
    }

    const targetUserId = editingRecord.user_id;
    const previousState = [...records];
    const newNetSalary = baseNum + allowNum - dedNum;

    // Optimistic UI Update
    setRecords((prev) =>
      prev.map((r) =>
        r.user_id === targetUserId
          ? {
              ...r,
              base_salary: baseNum,
              allowances: allowNum,
              deductions: dedNum,
              net_salary: newNetSalary,
              effective_date: effectiveDate,
            }
          : r
      )
    );

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/payroll/${targetUserId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base_salary: baseNum,
          allowances: allowNum,
          deductions: dedNum,
          effective_date: effectiveDate,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update payroll structure.");
      }

      toast.success(`Payroll updated for ${editingRecord.profile?.full_name || "employee"}!`);
      setEditingRecord(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      setRecords(previousState);
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredRecords = records.filter((r) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    const name = r.profile?.full_name?.toLowerCase() || "";
    const empId = r.profile?.employee_id?.toLowerCase() || "";
    const dept = r.profile?.department?.toLowerCase() || "";
    const email = r.profile?.email?.toLowerCase() || "";
    return name.includes(q) || empId.includes(q) || dept.includes(q) || email.includes(q);
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(val);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl font-bold">
          <Wallet className="h-5 w-5 text-primary" />
          Employee Payroll Administration
        </CardTitle>
        <CardDescription>
          Manage employee compensation structures, salary adjustments, and effective dates.
        </CardDescription>

        <div className="pt-4 max-w-md">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by employee name, ID, or department..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {filteredRecords.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">No employee payroll records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Base Salary</TableHead>
                  <TableHead>Allowances</TableHead>
                  <TableHead>Deductions</TableHead>
                  <TableHead>Net Salary</TableHead>
                  <TableHead>Effective Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">
                          {item.profile?.full_name || "Unknown Employee"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.profile?.employee_id || item.user_id.slice(0, 8)}{" "}
                          {item.profile?.department ? `• ${item.profile.department}` : ""}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{formatCurrency(item.base_salary)}</TableCell>
                    <TableCell className="text-emerald-600 dark:text-emerald-400 font-medium">
                      +{formatCurrency(item.allowances)}
                    </TableCell>
                    <TableCell className="text-destructive font-medium">
                      -{formatCurrency(item.deductions)}
                    </TableCell>
                    <TableCell className="font-bold text-primary">
                      {formatCurrency(item.net_salary)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {item.effective_date}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => handleOpenEdit(item)}>
                        <Edit3 className="h-4 w-4 mr-1" /> Edit Structure
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Edit Salary Modal */}
      <Dialog open={!!editingRecord} onOpenChange={(open) => !open && setEditingRecord(null)}>
        <DialogContent>
          <form onSubmit={handleSavePayroll}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                Edit Payroll Structure
              </DialogTitle>
              <DialogDescription>
                Update compensation details for{" "}
                <strong>{editingRecord?.profile?.full_name || "Employee"}</strong>.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="base-salary">Base Salary ($)</Label>
                <Input
                  id="base-salary"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 5000"
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="allowances">Allowances ($)</Label>
                  <Input
                    id="allowances"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 500"
                    value={allowances}
                    onChange={(e) => setAllowances(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="deductions">Deductions ($)</Label>
                  <Input
                    id="deductions"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 200"
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="effective-date">Effective Date</Label>
                <Input
                  id="effective-date"
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  required
                />
              </div>

              <div className="p-3 bg-muted/40 rounded-lg text-sm flex justify-between font-semibold">
                <span>Calculated Net Salary:</span>
                <span className="text-primary font-bold">
                  {formatCurrency(
                    (Number(baseSalary) || 0) +
                      (Number(allowances) || 0) -
                      (Number(deductions) || 0)
                  )}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingRecord(null)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

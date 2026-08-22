"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DollarSign, ArrowUpRight, ArrowDownRight, Wallet, Printer, Calendar } from "lucide-react";
import type { PayrollRecord } from "@/lib/payroll";

interface PayrollViewProps {
  payroll: PayrollRecord | null;
  isLoading?: boolean;
}

export function PayrollView({ payroll, isLoading }: PayrollViewProps) {
  if (isLoading) {
    return (
      <Card className="w-full">
        <CardContent className="p-8 text-center text-muted-foreground">
          Loading salary information...
        </CardContent>
      </Card>
    );
  }

  if (!payroll) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary" />
            Payroll & Compensation
          </CardTitle>
          <CardDescription>Your current salary structure details.</CardDescription>
        </CardHeader>
        <CardContent className="p-8 text-center text-muted-foreground">
          No payroll record assigned yet. Please contact HR or your administrator.
        </CardContent>
      </Card>
    );
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(val);
  };

  const handlePrintSalarySlip = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print:p-6 print:bg-white print:text-black">
      {/* Header card */}
      <Card className="w-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              <Wallet className="h-6 w-6 text-primary" />
              Salary & Pay Slip Overview
            </CardTitle>
            <CardDescription className="flex items-center gap-1.5 mt-1">
              <Calendar className="h-3.5 w-3.5" />
              Effective Date: {payroll.effective_date}
            </CardDescription>
          </div>

          <Button variant="outline" size="sm" onClick={handlePrintSalarySlip} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" />
            Print Pay Slip
          </Button>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
            {/* Base Salary */}
            <div className="p-4 rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Base Salary
                </span>
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-bold text-foreground">
                {formatCurrency(payroll.base_salary)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Base monthly rate</p>
            </div>

            {/* Allowances */}
            <div className="p-4 rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Allowances
                </span>
                <ArrowUpRight className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold text-foreground">
                {formatCurrency(payroll.allowances)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Bonuses & benefits</p>
            </div>

            {/* Deductions */}
            <div className="p-4 rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Deductions
                </span>
                <ArrowDownRight className="h-4 w-4 text-destructive" />
              </div>
              <div className="text-2xl font-bold text-foreground">
                {formatCurrency(payroll.deductions)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Taxes & withholdings</p>
            </div>

            {/* Net Salary */}
            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                  Net Payable
                </span>
                <Wallet className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-extrabold text-primary">
                {formatCurrency(payroll.net_salary)}
              </div>
              <p className="text-xs text-primary/80 mt-1">Final estimated payout</p>
            </div>
          </div>

          {/* Salary Breakdown Summary Table */}
          <div className="mt-8 border border-border rounded-xl p-4 bg-muted/20">
            <h4 className="text-sm font-semibold text-foreground mb-3">Pay Slip Statement</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">Basic Pay:</span>
                <span className="font-medium text-foreground">{formatCurrency(payroll.base_salary)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">Total Allowances (+):</span>
                <span className="font-medium text-foreground">{formatCurrency(payroll.allowances)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">Total Deductions (-):</span>
                <span className="font-medium text-destructive">-{formatCurrency(payroll.deductions)}</span>
              </div>
              <div className="flex justify-between py-2 font-bold text-base text-foreground pt-3">
                <span>Net Salary Payable:</span>
                <span className="text-primary">{formatCurrency(payroll.net_salary)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

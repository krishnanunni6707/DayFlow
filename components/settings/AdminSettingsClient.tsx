"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { UserProfile } from "@/lib/types";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface AdminSettingsClientProps {
  adminProfile: UserProfile;
}

// ---------------------------------------------------------------------------
// Default Settings Schema
// ---------------------------------------------------------------------------
const DEFAULT_SETTINGS = {
  // Organization
  companyName: "Dayflow Technologies Inc.",
  companyEmail: "hr@dayflow.dev",
  supportPhone: "+1 (800) 555-0199",
  websiteUrl: "https://dayflow.dev",
  companyAddress: "100 Innovation Boulevard, Suite 400, San Francisco, CA 94105",
  defaultCurrency: "USD ($)",
  defaultTimezone: "America/Los_Angeles (UTC-08:00)",
  taxId: "EIN-82-4910283",

  // Attendance
  workHoursPerDay: 8,
  workWeek: "mon_fri",
  officeStartTime: "09:00",
  officeEndTime: "17:00",
  gracePeriodMinutes: 15,
  halfDayThresholdHours: 4,
  autoCheckout: true,
  allowRemoteCheckin: true,

  // Leave
  annualPaidLeaveQuota: 18,
  sickLeaveQuota: 10,
  casualLeaveQuota: 6,
  maxCarryOverDays: 5,
  requireAdminApproval: true,
  leaveNoticeDays: 2,

  // Payroll
  payCycle: "monthly",
  payDay: "last_working_day",
  taxDeductionPercent: 10,
  autoGeneratePayslips: true,
  emailPayslipsToEmployees: true,

  // Security & Notifications
  enforce2FA: false,
  sessionTimeoutHours: 8,
  notifyOnLeaveSubmit: true,
  notifyOnCheckInLate: true,
  auditLoggingEnabled: true,
};

const STORAGE_KEY = "dayflow_admin_system_settings_v1";

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------
function BuildingIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  );
}

function BanknotesIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  );
}

function ServerIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 14.25h13.5m-13.5 0a3 3 0 01-3-3m3 3a3 3 0 100 6h13.5a3 3 0 100-6m-16.5-3a3 3 0 013-3h13.5a3 3 0 013 3m-19.5 0a4.5 4.5 0 01.9-2.7L5.75 5.1a3 3 0 012.4-1.1h7.7a3 3 0 012.4 1.1l1.6 3.45a4.5 4.5 0 01.9 2.7" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function AdminSettingsClient({ adminProfile }: AdminSettingsClientProps) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("organization");

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(cached) });
      }
    } catch (e) {
      console.warn("Failed to load settings from storage:", e);
    }
  }, []);

  function handleSave(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setTimeout(() => {
        setSaving(false);
        toast.success("System & HR settings saved successfully!");
      }, 300);
    } catch (e) {
      setSaving(false);
      toast.error("Failed to save settings to local storage.");
    }
  }

  function handleResetDefaults() {
    if (window.confirm("Are you sure you want to reset all settings to company defaults?")) {
      setSettings(DEFAULT_SETTINGS);
      localStorage.removeItem(STORAGE_KEY);
      toast.info("Settings restored to factory defaults.");
    }
  }

  function handleExportConfig() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(settings, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Dayflow_HR_Config_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast.success("Configuration exported to JSON.");
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">System & HR Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure organization profiles, work shifts, leave policies, payroll schedules, and security rules.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={handleResetDefaults}>
            Reset Defaults
          </Button>
          <Button size="sm" onClick={() => handleSave()} disabled={saving} className="gap-1.5 shadow-sm">
            <SaveIcon />
            {saving ? "Saving…" : "Save All Changes"}
          </Button>
        </div>
      </div>

      {/* Main Tabs Container */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Tab Navigation List */}
          <div className="px-5 pt-4 border-b border-border bg-muted/20">
            <TabsList className="grid grid-cols-2 md:grid-cols-6 h-auto p-1 bg-muted/60">
              <TabsTrigger value="organization" className="gap-1.5 text-xs py-2">
                <BuildingIcon />
                Organization
              </TabsTrigger>
              <TabsTrigger value="attendance" className="gap-1.5 text-xs py-2">
                <ClockIcon />
                Attendance
              </TabsTrigger>
              <TabsTrigger value="leave" className="gap-1.5 text-xs py-2">
                <CalendarIcon />
                Leave
              </TabsTrigger>
              <TabsTrigger value="payroll" className="gap-1.5 text-xs py-2">
                <BanknotesIcon />
                Payroll
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-1.5 text-xs py-2">
                <ShieldCheckIcon />
                Security
              </TabsTrigger>
              <TabsTrigger value="system" className="gap-1.5 text-xs py-2">
                <ServerIcon />
                System
              </TabsTrigger>
            </TabsList>
          </div>

          {/* ── TAB 1: ORGANIZATION ────────────────────────────────────────── */}
          <TabsContent value="organization" className="p-6 focus-visible:outline-none">
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-foreground">Company & Organization Profile</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  General organizational identity displayed across employee communications and payslips.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="companyName">Company / Legal Entity Name</Label>
                  <Input
                    id="companyName"
                    value={settings.companyName}
                    onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="companyEmail">Corporate HR Email</Label>
                  <Input
                    id="companyEmail"
                    type="email"
                    value={settings.companyEmail}
                    onChange={(e) => setSettings({ ...settings, companyEmail: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="supportPhone">HR Support Contact Number</Label>
                  <Input
                    id="supportPhone"
                    value={settings.supportPhone}
                    onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="websiteUrl">Company Website</Label>
                  <Input
                    id="websiteUrl"
                    value={settings.websiteUrl}
                    onChange={(e) => setSettings({ ...settings, websiteUrl: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="defaultCurrency">Base Currency</Label>
                  <select
                    id="defaultCurrency"
                    value={settings.defaultCurrency}
                    onChange={(e) => setSettings({ ...settings, defaultCurrency: e.target.value })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="USD ($)">USD ($) — United States Dollar</option>
                    <option value="EUR (€)">EUR (€) — Euro</option>
                    <option value="GBP (£)">GBP (£) — British Pound</option>
                    <option value="INR (₹)">INR (₹) — Indian Rupee</option>
                    <option value="CAD ($)">CAD ($) — Canadian Dollar</option>
                    <option value="AUD ($)">AUD ($) — Australian Dollar</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="defaultTimezone">Primary Timezone</Label>
                  <select
                    id="defaultTimezone"
                    value={settings.defaultTimezone}
                    onChange={(e) => setSettings({ ...settings, defaultTimezone: e.target.value })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="America/Los_Angeles (UTC-08:00)">Pacific Time (US & Canada, UTC-08:00)</option>
                    <option value="America/New_York (UTC-05:00)">Eastern Time (US & Canada, UTC-05:00)</option>
                    <option value="Europe/London (UTC+00:00)">London, Dublin (UTC+00:00)</option>
                    <option value="Asia/Kolkata (UTC+05:30)">India Standard Time (IST, UTC+05:30)</option>
                    <option value="Asia/Tokyo (UTC+09:00)">Tokyo, Japan (JST, UTC+09:00)</option>
                    <option value="Australia/Sydney (UTC+10:00)">Sydney, Australia (AEST, UTC+10:00)</option>
                  </select>
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="companyAddress">Headquarters Address</Label>
                  <Input
                    id="companyAddress"
                    value={settings.companyAddress}
                    onChange={(e) => setSettings({ ...settings, companyAddress: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="taxId">Federal Tax ID / EIN</Label>
                  <Input
                    id="taxId"
                    value={settings.taxId}
                    onChange={(e) => setSettings({ ...settings, taxId: e.target.value })}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving Changes…" : "Save Organization Settings"}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* ── TAB 2: ATTENDANCE ──────────────────────────────────────────── */}
          <TabsContent value="attendance" className="p-6 focus-visible:outline-none">
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-foreground">Work Hours & Shift Policies</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Define daily working hours, grace periods for tardiness, and auto check-out automation.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="workHoursPerDay">Standard Daily Work Hours</Label>
                  <Input
                    id="workHoursPerDay"
                    type="number"
                    min="4"
                    max="12"
                    step="0.5"
                    value={settings.workHoursPerDay}
                    onChange={(e) => setSettings({ ...settings, workHoursPerDay: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="workWeek">Operating Work Week</Label>
                  <select
                    id="workWeek"
                    value={settings.workWeek}
                    onChange={(e) => setSettings({ ...settings, workWeek: e.target.value })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="mon_fri">Monday to Friday (5-Day Standard)</option>
                    <option value="mon_sat">Monday to Saturday (6-Day)</option>
                    <option value="sun_thu">Sunday to Thursday (Middle East)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="officeStartTime">Office Shift Start Time</Label>
                  <Input
                    id="officeStartTime"
                    type="time"
                    value={settings.officeStartTime}
                    onChange={(e) => setSettings({ ...settings, officeStartTime: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="officeEndTime">Office Shift End Time</Label>
                  <Input
                    id="officeEndTime"
                    type="time"
                    value={settings.officeEndTime}
                    onChange={(e) => setSettings({ ...settings, officeEndTime: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="gracePeriodMinutes">Late Check-in Grace Period (Minutes)</Label>
                  <Input
                    id="gracePeriodMinutes"
                    type="number"
                    min="0"
                    max="60"
                    value={settings.gracePeriodMinutes}
                    onChange={(e) => setSettings({ ...settings, gracePeriodMinutes: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="halfDayThresholdHours">Half-day Minimum Hours</Label>
                  <Input
                    id="halfDayThresholdHours"
                    type="number"
                    min="2"
                    max="8"
                    value={settings.halfDayThresholdHours}
                    onChange={(e) => setSettings({ ...settings, halfDayThresholdHours: Number(e.target.value) })}
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.autoCheckout}
                    onChange={(e) => setSettings({ ...settings, autoCheckout: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Automatic Shift Auto-Checkout</span>
                    <span className="text-xs text-muted-foreground block">
                      Automatically records check-out at midnight if an employee forgets to clock out.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.allowRemoteCheckin}
                    onChange={(e) => setSettings({ ...settings, allowRemoteCheckin: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Allow Remote / Mobile Clock-in</span>
                    <span className="text-xs text-muted-foreground block">
                      Employees can clock attendance from remote devices or off-site locations.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving Changes…" : "Save Attendance Settings"}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* ── TAB 3: LEAVE ──────────────────────────────────────────────── */}
          <TabsContent value="leave" className="p-6 focus-visible:outline-none">
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-foreground">Leave Quotas & Approval Rules</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Set annual paid time off (PTO), sick leaves, and administrator review requirements.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="annualPaidLeaveQuota">Annual Paid Leave (Days)</Label>
                  <Input
                    id="annualPaidLeaveQuota"
                    type="number"
                    min="0"
                    max="60"
                    value={settings.annualPaidLeaveQuota}
                    onChange={(e) => setSettings({ ...settings, annualPaidLeaveQuota: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sickLeaveQuota">Annual Sick Leave (Days)</Label>
                  <Input
                    id="sickLeaveQuota"
                    type="number"
                    min="0"
                    max="30"
                    value={settings.sickLeaveQuota}
                    onChange={(e) => setSettings({ ...settings, sickLeaveQuota: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="casualLeaveQuota">Casual / Personal Leave (Days)</Label>
                  <Input
                    id="casualLeaveQuota"
                    type="number"
                    min="0"
                    max="30"
                    value={settings.casualLeaveQuota}
                    onChange={(e) => setSettings({ ...settings, casualLeaveQuota: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="maxCarryOverDays">Max Carry-over to Next Year (Days)</Label>
                  <Input
                    id="maxCarryOverDays"
                    type="number"
                    min="0"
                    max="15"
                    value={settings.maxCarryOverDays}
                    onChange={(e) => setSettings({ ...settings, maxCarryOverDays: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="leaveNoticeDays">Minimum Notice Required (Days)</Label>
                  <Input
                    id="leaveNoticeDays"
                    type="number"
                    min="0"
                    max="30"
                    value={settings.leaveNoticeDays}
                    onChange={(e) => setSettings({ ...settings, leaveNoticeDays: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.requireAdminApproval}
                    onChange={(e) => setSettings({ ...settings, requireAdminApproval: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Require HR / Admin Review & Approval</span>
                    <span className="text-xs text-muted-foreground block">
                      All employee leave requests enter a pending state until reviewed by an administrator.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving Changes…" : "Save Leave Settings"}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* ── TAB 4: PAYROLL ────────────────────────────────────────────── */}
          <TabsContent value="payroll" className="p-6 focus-visible:outline-none">
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-foreground">Payroll & Compensation Cycles</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure disbursement frequency, standard tax withholding defaults, and digital payslip delivery.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="payCycle">Payroll Frequency</Label>
                  <select
                    id="payCycle"
                    value={settings.payCycle}
                    onChange={(e) => setSettings({ ...settings, payCycle: e.target.value })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="monthly">Monthly (12 cycles / year)</option>
                    <option value="bi_weekly">Bi-weekly (Every 2 weeks, 26 cycles)</option>
                    <option value="semi_monthly">Semi-monthly (15th and Last day, 24 cycles)</option>
                    <option value="weekly">Weekly (52 cycles / year)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="payDay">Disbursement Schedule</Label>
                  <select
                    id="payDay"
                    value={settings.payDay}
                    onChange={(e) => setSettings({ ...settings, payDay: e.target.value })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="last_working_day">Last Working Day of the Month</option>
                    <option value="first_of_month">1st of Next Month</option>
                    <option value="fifteenth">15th of the Month</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="taxDeductionPercent">Default Standard Withholding Tax (%)</Label>
                  <Input
                    id="taxDeductionPercent"
                    type="number"
                    min="0"
                    max="50"
                    value={settings.taxDeductionPercent}
                    onChange={(e) => setSettings({ ...settings, taxDeductionPercent: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.autoGeneratePayslips}
                    onChange={(e) => setSettings({ ...settings, autoGeneratePayslips: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Auto-generate Payslips on Cycle End</span>
                    <span className="text-xs text-muted-foreground block">
                      Generates digital PDF payslips automatically for all active staff upon cycle closure.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.emailPayslipsToEmployees}
                    onChange={(e) => setSettings({ ...settings, emailPayslipsToEmployees: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Email Payslip Notifications to Employees</span>
                    <span className="text-xs text-muted-foreground block">
                      Sends an automated notification email when new compensation records are published.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving Changes…" : "Save Payroll Settings"}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* ── TAB 5: SECURITY ───────────────────────────────────────────── */}
          <TabsContent value="security" className="p-6 focus-visible:outline-none">
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-foreground">Access Security & Notification Alerts</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Manage authentication constraints, session duration limits, and automated admin alerts.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="sessionTimeoutHours">Session Inactivity Timeout (Hours)</Label>
                  <select
                    id="sessionTimeoutHours"
                    value={settings.sessionTimeoutHours}
                    onChange={(e) => setSettings({ ...settings, sessionTimeoutHours: Number(e.target.value) })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value={1}>1 Hour (Strict)</option>
                    <option value={4}>4 Hours</option>
                    <option value={8}>8 Hours (Standard Workday)</option>
                    <option value={24}>24 Hours</option>
                    <option value={168}>7 Days (Extended)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.enforce2FA}
                    onChange={(e) => setSettings({ ...settings, enforce2FA: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Enforce Two-Factor Authentication (2FA)</span>
                    <span className="text-xs text-muted-foreground block">
                      Require MFA / TOTP verification for all accounts with Admin or Manager privileges.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.notifyOnLeaveSubmit}
                    onChange={(e) => setSettings({ ...settings, notifyOnLeaveSubmit: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Instant Alert on Leave Submission</span>
                    <span className="text-xs text-muted-foreground block">
                      Notify HR administrators immediately when an employee files a new leave application.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={settings.auditLoggingEnabled}
                    onChange={(e) => setSettings({ ...settings, auditLoggingEnabled: e.target.checked })}
                    className="mt-0.5 rounded border-input"
                  />
                  <div>
                    <span className="text-sm font-medium text-foreground block">Detailed Audit Logging</span>
                    <span className="text-xs text-muted-foreground block">
                      Record administrative profile edits, payroll alterations, and role changes in the security audit table.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving Changes…" : "Save Security Settings"}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* ── TAB 6: SYSTEM ─────────────────────────────────────────────── */}
          <TabsContent value="system" className="p-6 focus-visible:outline-none">
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-foreground">System Health & Data Maintenance</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Monitor core microservices, database connectivity, and configuration export/backup.
                </p>
              </div>

              {/* Service Health Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Prisma ORM</span>
                    <Badge variant="default" className="bg-green-600 text-xs">
                      Connected
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">Postgres Database</p>
                  <p className="text-xs text-muted-foreground">Schema v1.0.4 · Pool Active</p>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Supabase Auth</span>
                    <Badge variant="default" className="bg-green-600 text-xs">
                      Operational
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">Authentication Engine</p>
                  <p className="text-xs text-muted-foreground">JWT Session Tokens · RLS Enabled</p>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Storage Engine</span>
                    <Badge variant="default" className="bg-green-600 text-xs">
                      Healthy
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">Document Storage</p>
                  <p className="text-xs text-muted-foreground">Employee Documents & Avatars</p>
                </div>
              </div>

              {/* Data & Backup Tools */}
              <div className="p-5 rounded-xl border border-border bg-muted/20 space-y-4">
                <h4 className="text-sm font-semibold text-foreground">Data Management & Backup</h4>
                <p className="text-xs text-muted-foreground">
                  Export system settings, employee policy rules, and shift parameters as a portable JSON file.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <Button variant="outline" size="sm" onClick={handleExportConfig}>
                    Export Configuration (.JSON)
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      localStorage.clear();
                      toast.success("Local application cache cleared.");
                    }}
                  >
                    Clear Local App Cache
                  </Button>
                </div>
              </div>

              {/* Administrator Info */}
              <div className="p-4 rounded-xl border border-border bg-card flex items-center justify-between text-xs text-muted-foreground">
                <span>Active Administrator: <strong className="text-foreground">{adminProfile.full_name || adminProfile.email}</strong> ({adminProfile.employee_id})</span>
                <span>Dayflow HRMS v0.1.0 (Production Build)</span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

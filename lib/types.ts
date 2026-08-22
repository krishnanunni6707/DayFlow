// ---------------------------------------------------------------------------
// Dayflow HRMS — Shared API Types
// ---------------------------------------------------------------------------
// These shapes are the contract between API routes and UI consumers.
// All team members should import from this file — do not redefine locally.

// ---------------------------------------------------------------------------
// Core Domain Types
// ---------------------------------------------------------------------------

export type UserRole = "employee" | "admin";
export type AttendanceStatus = "present" | "absent" | "half_day" | "leave";
export type LeaveType = "paid" | "sick" | "unpaid";
export type LeaveStatus = "pending" | "approved" | "rejected";

/** Matches the `profiles` table exactly. */
export interface UserProfile {
  id: string;
  employee_id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  phone: string | null;
  address: string | null;
  job_title: string | null;
  department: string | null;
  date_joined: string | null; // ISO date string
  profile_picture_url: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface UserDocument {
  id: string;
  user_id: string;
  file_name: string;
  file_url: string;
  uploaded_at: string | null;
}

export interface AttendanceRecord {
  id: string;
  user_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: AttendanceStatus;
  created_at: string | null;
}

// ---------------------------------------------------------------------------
// Activity Feed
// ---------------------------------------------------------------------------

export type ActivityType =
  | "attendance_check_in"
  | "attendance_check_out"
  | "leave_request"
  | "leave_approved"
  | "leave_rejected"
  | "profile_updated"
  | "payroll_processed"
  | "system";

export interface ActivityFeedItem {
  id: string;
  type: ActivityType;
  description: string;
  timestamp: string; // ISO datetime string
  /** Optional link for "view details" */
  href?: string;
}

// ---------------------------------------------------------------------------
// Dashboard Summary (Employee Dashboard)
// ---------------------------------------------------------------------------

export interface AttendanceSummary {
  present_days: number;
  absent_days: number;
  half_days: number;
  total_working_days: number;
  today_status: "present" | "absent" | "half_day" | "leave" | "weekend";
}

export interface LeaveSummary {
  total_leaves: number;
  used_leaves: number;
  pending_requests: number;
  approved_requests: number;
}

export interface PayrollSummary {
  last_payment_date: string | null;
  last_payment_amount: number | null;
  currency: string;
}

/** Response shape for GET /api/dashboard/summary */
export interface DashboardSummary {
  profile: UserProfile;
  attendance: AttendanceSummary;
  leave: LeaveSummary;
  payroll: PayrollSummary;
  recent_activity: ActivityFeedItem[];
}

// ---------------------------------------------------------------------------
// Admin Dashboard
// ---------------------------------------------------------------------------

export interface AdminSummaryWidgets {
  total_employees: number;
  present_today: number;
  on_leave_today: number;
  pending_approvals: number;
}

/** Response shape for GET /api/admin/employees */
export interface AdminEmployeeListResponse {
  employees: UserProfile[];
  total: number;
}

// ---------------------------------------------------------------------------
// Generic API Response Wrapper
// ---------------------------------------------------------------------------

/** Success response */
export interface ApiSuccess<T = undefined> {
  success: true;
  data?: T;
  message?: string;
}

/** Error response */
export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T = undefined> = ApiSuccess<T> | ApiError;

// ---------------------------------------------------------------------------
// Auth API Shapes
// ---------------------------------------------------------------------------

export interface SignUpBody {
  employee_id: string;
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface LoginResponseData {
  role: UserRole;
  redirectTo: string;
}

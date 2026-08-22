"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase";
import type { UserRole } from "@/lib/types";

// ---------------------------------------------------------------------------
// Form validation helpers
// ---------------------------------------------------------------------------
function validateEmployeeId(val: string) {
  if (!val.trim()) return "Employee ID is required.";
  if (!/^[A-Za-z0-9\-_]+$/.test(val))
    return "Employee ID may only contain letters, numbers, hyphens, and underscores.";
  return null;
}

function validateFullName(val: string) {
  if (!val.trim()) return "Full name is required.";
  if (val.trim().length < 2) return "Full name must be at least 2 characters.";
  return null;
}

function validateEmail(val: string) {
  if (!val.trim()) return "Email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return "Enter a valid email address.";
  return null;
}

function validatePassword(val: string) {
  if (!val) return "Password is required.";
  if (val.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(val)) return "Password must contain at least one uppercase letter.";
  if (!/[0-9]/.test(val)) return "Password must contain at least one number.";
  return null;
}

function validateConfirmPassword(password: string, confirm: string) {
  if (!confirm) return "Please confirm your password.";
  if (confirm !== password) return "Passwords do not match.";
  return null;
}

// ---------------------------------------------------------------------------
// Field component
// ---------------------------------------------------------------------------
interface FieldProps {
  id: string;
  label: string;
  error?: string | null;
  children: React.ReactNode;
}

function Field({ id, label, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Signup Page
// ---------------------------------------------------------------------------
export default function SignupPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    employee_id: "",
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
    role: "employee" as UserRole,
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: null }));
  }

  function validate(): boolean {
    const newErrors: Record<string, string | null> = {
      employee_id: validateEmployeeId(form.employee_id),
      full_name: validateFullName(form.full_name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirm_password: validateConfirmPassword(
        form.password,
        form.confirm_password
      ),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      // Call Supabase directly from the browser — same pattern as login.
      // This avoids a fetch-to-API-route hop and gives us the real error.
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            employee_id: form.employee_id.trim(),
            full_name: form.full_name.trim(),
            role: form.role,
          },
        },
      });

      if (error) {
        console.error("[signup] Supabase error:", error.message);
        const friendly =
          error.message.includes("already registered") ||
          error.message.includes("already been registered")
            ? "An account with this email already exists."
            : error.message.includes("Database error") ||
              error.message.includes("trigger")
            ? "Database not ready — run the Supabase SQL setup first."
            : error.message;
        toast.error(friendly);
        return;
      }

      if (!data.user) {
        toast.error("Sign up failed — no user returned. Please try again.");
        return;
      }

      toast.success("Account created! Check your email to verify your account.");
      router.push("/verify-email");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      console.error("[signup] Unexpected error:", msg);
      toast.error(`Unexpected error: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl shadow-sm p-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground">
          Join Dayflow — your team&rsquo;s HR platform.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {/* Employee ID */}
        <Field
          id="employee_id"
          label="Employee ID"
          error={errors.employee_id}
        >
          <input
            id="employee_id"
            type="text"
            autoComplete="username"
            placeholder="e.g. EMP-001"
            value={form.employee_id}
            onChange={(e) => update("employee_id", e.target.value)}
            aria-describedby={errors.employee_id ? "employee_id-error" : undefined}
            aria-invalid={!!errors.employee_id}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>

        {/* Full Name */}
        <Field id="full_name" label="Full Name" error={errors.full_name}>
          <input
            id="full_name"
            type="text"
            autoComplete="name"
            placeholder="Jane Smith"
            value={form.full_name}
            onChange={(e) => update("full_name", e.target.value)}
            aria-describedby={errors.full_name ? "full_name-error" : undefined}
            aria-invalid={!!errors.full_name}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>

        {/* Email */}
        <Field id="email" label="Email address" error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="jane@company.com"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            aria-describedby={errors.email ? "email-error" : undefined}
            aria-invalid={!!errors.email}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>

        {/* Role */}
        <Field id="role" label="Role">
          <select
            id="role"
            value={form.role}
            onChange={(e) => update("role", e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
        </Field>

        {/* Password */}
        <Field id="password" label="Password" error={errors.password}>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Min 8 chars, 1 uppercase, 1 number"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            aria-describedby={errors.password ? "password-error" : undefined}
            aria-invalid={!!errors.password}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>

        {/* Confirm Password */}
        <Field
          id="confirm_password"
          label="Confirm Password"
          error={errors.confirm_password}
        >
          <input
            id="confirm_password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={form.confirm_password}
            onChange={(e) => update("confirm_password", e.target.value)}
            aria-describedby={
              errors.confirm_password ? "confirm_password-error" : undefined
            }
            aria-invalid={!!errors.confirm_password}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>

        {/* Submit */}
        <button
          id="signup-submit"
          type="submit"
          disabled={loading}
          className="mt-2 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          {loading ? (
            <>
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      {/* Footer */}
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

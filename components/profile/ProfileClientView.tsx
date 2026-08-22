"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import type { UserProfile, UserRole, UserDocument } from "@/lib/types";

interface ProfileClientViewProps {
  initialProfile: UserProfile;
  initialDocuments: UserDocument[];
  initialPayroll: any;
  viewerRole: UserRole;
  isSelf: boolean;
}

export function ProfileClientView({
  initialProfile,
  initialDocuments,
  initialPayroll,
  viewerRole,
  isSelf,
}: ProfileClientViewProps) {
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [documents, setDocuments] = useState<UserDocument[]>(initialDocuments);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  const isAdmin = viewerRole === "admin";

  // Form state
  const [formData, setFormData] = useState({
    full_name: profile.full_name || "",
    phone: profile.phone || "",
    address: profile.address || "",
    job_title: profile.job_title || "",
    department: profile.department || "",
    date_joined: profile.date_joined ? profile.date_joined.split("T")[0] : "",
    role: profile.role || "employee",
  });

  // Calculate readOnlyFields list based on role
  const readOnlyFields = {
    full_name: !isAdmin,
    phone: false,
    address: false,
    job_title: !isAdmin,
    department: !isAdmin,
    date_joined: !isAdmin,
    role: !isAdmin,
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // Build payload containing only editable fields for this role
      const payload: Record<string, any> = {
        phone: formData.phone,
        address: formData.address,
      };

      if (isAdmin) {
        payload.full_name = formData.full_name;
        payload.job_title = formData.job_title;
        payload.department = formData.department;
        payload.date_joined = formData.date_joined;
        payload.role = formData.role;
      }

      const res = await fetch(`/api/profile/${profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to update profile");
      }

      setProfile(json.data);
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error((err as Error).message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    const data = new FormData();
    data.append("file", file);
    data.append("type", "photo");

    try {
      const res = await fetch(`/api/profile/${profile.id}/documents`, {
        method: "POST",
        body: data,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to upload photo");
      }

      const newUrl = json.data.profile_picture_url;
      setProfile((prev) => ({ ...prev, profile_picture_url: newUrl }));
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error((err as Error).message || "Failed to upload photo");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingDoc(true);
    const data = new FormData();
    data.append("file", file);
    data.append("type", "document");

    try {
      const res = await fetch(`/api/profile/${profile.id}/documents`, {
        method: "POST",
        body: data,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to upload document");
      }

      setDocuments((prev) => [json.data, ...prev]);
      toast.success("Document uploaded successfully!");
    } catch (err) {
      toast.error((err as Error).message || "Failed to upload document");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const initials = profile.full_name
    ? profile.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .substring(0, 2)
    : "DF";

  return (
    <div className="space-y-6">
      {/* Header Profile Card */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/10" />
        <CardContent className="-mt-12 pt-0 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 pb-6">
          <div className="flex items-end gap-4">
            <div className="relative group">
              <Avatar className="w-24 h-24 border-4 border-card shadow-md">
                <AvatarImage src={profile.profile_picture_url || undefined} alt={profile.full_name || "Profile"} />
                <AvatarFallback className="text-xl font-bold bg-primary text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              {(isSelf || isAdmin) && (
                <label className="absolute inset-0 bg-black/40 text-white flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-xs font-medium">
                  {isUploadingPhoto ? "Uploading..." : "Change"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={isUploadingPhoto}
                  />
                </label>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground">{profile.full_name || "Unnamed Employee"}</h1>
                <Badge variant={profile.role === "admin" ? "default" : "secondary"}>
                  {profile.role}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {profile.job_title || "Team Member"} &middot; {profile.department || "General"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">ID: {profile.employee_id}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs Section */}
      <Tabs defaultValue="personal" className="w-full">
        <TabsList className="grid w-full grid-cols-4 sm:w-auto sm:inline-flex">
          <TabsTrigger value="personal">Personal</TabsTrigger>
          <TabsTrigger value="job">Job</TabsTrigger>
          <TabsTrigger value="salary">Salary</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        {/* 1. Personal Tab */}
        <TabsContent value="personal">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                {isAdmin
                  ? "Admin edit mode: modify any personal or employment detail."
                  : "View and edit your contact information."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleFormSubmit} className="space-y-4 max-w-2xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => handleInputChange("full_name", e.target.value)}
                      disabled={readOnlyFields.full_name}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange("address", e.target.value)}
                    placeholder="123 Main St, Suite 100, City, Country"
                    className="mt-1"
                  />
                </div>

                {isAdmin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
                    <div>
                      <Label htmlFor="job_title">Job Title</Label>
                      <Input
                        id="job_title"
                        value={formData.job_title}
                        onChange={(e) => handleInputChange("job_title", e.target.value)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="department">Department</Label>
                      <Input
                        id="department"
                        value={formData.department}
                        onChange={(e) => handleInputChange("department", e.target.value)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="date_joined">Date Joined</Label>
                      <Input
                        id="date_joined"
                        type="date"
                        value={formData.date_joined}
                        onChange={(e) => handleInputChange("date_joined", e.target.value)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="role">User Role</Label>
                      <select
                        id="role"
                        value={formData.role}
                        onChange={(e) => handleInputChange("role", e.target.value)}
                        className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                      >
                        <option value="employee">Employee</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. Job Tab */}
        <TabsContent value="job">
          <Card>
            <CardHeader>
              <CardTitle>Employment Details</CardTitle>
              <CardDescription>Official job classification and organization structure.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 max-w-2xl text-sm">
                <div>
                  <dt className="text-muted-foreground font-medium">Employee ID</dt>
                  <dd className="mt-1 font-semibold text-foreground">{profile.employee_id}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Work Email</dt>
                  <dd className="mt-1 font-semibold text-foreground">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Job Title</dt>
                  <dd className="mt-1 font-semibold text-foreground">{profile.job_title || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Department</dt>
                  <dd className="mt-1 font-semibold text-foreground">{profile.department || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Date Joined</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {profile.date_joined ? new Date(profile.date_joined).toLocaleDateString() : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">System Role</dt>
                  <dd className="mt-1 font-semibold text-foreground capitalize">{profile.role}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. Salary Tab (Read-Only) */}
        <TabsContent value="salary">
          <Card>
            <CardHeader>
              <CardTitle>Compensation & Salary</CardTitle>
              <CardDescription>Read-only overview of compensation package.</CardDescription>
            </CardHeader>
            <CardContent>
              {initialPayroll ? (
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl text-sm">
                  <div className="p-4 bg-muted/40 rounded-lg border border-border">
                    <dt className="text-xs font-semibold text-muted-foreground uppercase">Base Salary</dt>
                    <dd className="mt-2 text-xl font-bold text-foreground">
                      ${Number(initialPayroll.base_salary || 0).toLocaleString()}
                    </dd>
                  </div>
                  <div className="p-4 bg-muted/40 rounded-lg border border-border">
                    <dt className="text-xs font-semibold text-muted-foreground uppercase">Allowances</dt>
                    <dd className="mt-2 text-xl font-bold text-foreground">
                      ${Number(initialPayroll.allowances || 0).toLocaleString()}
                    </dd>
                  </div>
                  <div className="p-4 bg-muted/40 rounded-lg border border-border">
                    <dt className="text-xs font-semibold text-muted-foreground uppercase">Deductions</dt>
                    <dd className="mt-2 text-xl font-bold text-foreground">
                      ${Number(initialPayroll.deductions || 0).toLocaleString()}
                    </dd>
                  </div>
                </dl>
              ) : (
                <div className="p-6 text-center text-muted-foreground text-sm border border-dashed rounded-lg">
                  No salary record available yet.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. Documents Tab */}
        <TabsContent value="documents">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Documents</CardTitle>
                <CardDescription>Manage and view employee documents and files.</CardDescription>
              </div>
              {(isSelf || isAdmin) && (
                <label className={cn(buttonVariants({ size: "sm" }), "cursor-pointer")}>
                  {isUploadingDoc ? "Uploading..." : "Upload Document"}
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleDocumentUpload}
                    disabled={isUploadingDoc}
                  />
                </label>
              )}
            </CardHeader>
            <CardContent>
              {documents.length > 0 ? (
                <div className="divide-y divide-border rounded-md border border-border">
                  {documents.map((doc) => (
                    <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-muted/30">
                      <div>
                        <p className="text-sm font-medium text-foreground">{doc.file_name}</p>
                        <p className="text-xs text-muted-foreground">
                          Uploaded on {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : "Recently"}
                        </p>
                      </div>
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        View / Download
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground text-sm border border-dashed rounded-lg">
                  No documents uploaded yet.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

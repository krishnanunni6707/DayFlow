"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Textarea } from "@/components/ui/textarea";
import { Check, X, Search, Filter, Loader2, Calendar } from "lucide-react";
import { toast } from "sonner";

export interface AdminLeaveItem {
  id: string;
  user_id: string;
  leave_type: "paid" | "sick" | "unpaid";
  date_from: string;
  date_to: string;
  remarks?: string | null;
  status: "pending" | "approved" | "rejected";
  admin_comment?: string | null;
  created_at?: string;
  profile?: {
    full_name?: string | null;
    employee_id?: string | null;
    email?: string | null;
    department?: string | null;
  } | null;
}

interface AdminLeaveTableProps {
  initialRequests: AdminLeaveItem[];
  onRefresh?: () => void;
}

export function AdminLeaveTable({ initialRequests, onRefresh }: AdminLeaveTableProps) {
  const [requests, setRequests] = useState<AdminLeaveItem[]>(initialRequests);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Modal / Review action state
  const [selectedLeave, setSelectedLeave] = useState<AdminLeaveItem | null>(null);
  const [actionType, setActionType] = useState<"approved" | "rejected" | null>(null);
  const [adminComment, setAdminComment] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Sync if initialRequests prop updates
  if (initialRequests !== requests && initialRequests.length !== requests.length) {
    setRequests(initialRequests);
  }

  const handleOpenActionModal = (leave: AdminLeaveItem, action: "approved" | "rejected") => {
    setSelectedLeave(leave);
    setActionType(action);
    setAdminComment("");
  };

  const handleConfirmDecision = async () => {
    if (!selectedLeave || !actionType) return;

    const leaveId = selectedLeave.id;
    const previousState = [...requests];

    // Optimistic UI Update
    setRequests((prev) =>
      prev.map((r) =>
        r.id === leaveId
          ? { ...r, status: actionType, admin_comment: adminComment.trim() || null }
          : r
      )
    );

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/leave/${leaveId}/decision`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: actionType,
          admin_comment: adminComment.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || `Failed to ${actionType} leave request.`);
      }

      toast.success(`Leave request ${actionType} successfully!`);
      setSelectedLeave(null);
      setActionType(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      // Revert optimistic update on error
      setRequests(previousState);
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (typeFilter !== "all" && r.leave_type !== typeFilter) return false;
    if (searchTerm) {
      const query = searchTerm.toLowerCase();
      const name = r.profile?.full_name?.toLowerCase() || "";
      const empId = r.profile?.employee_id?.toLowerCase() || "";
      const email = r.profile?.email?.toLowerCase() || "";
      const dept = r.profile?.department?.toLowerCase() || "";
      return name.includes(query) || empId.includes(query) || email.includes(query) || dept.includes(query);
    }
    return true;
  });

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl font-bold">
          <Calendar className="h-5 w-5 text-primary" />
          Leave Approval Requests
        </CardTitle>
        <CardDescription>
          Review and approve or reject employee time-off requests.
        </CardDescription>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search employee, ID, or department..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
              <SelectTrigger className="w-[140px]">
                <Filter className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={(v) => v && setTypeFilter(v)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Leave Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="sick">Sick</SelectItem>
                <SelectItem value="unpaid">Unpaid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {filteredRequests.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">No leave requests match your criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">
                          {item.profile?.full_name || "Unknown Employee"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.profile?.employee_id || item.user_id.slice(0, 8)} {item.profile?.department ? `• ${item.profile.department}` : ""}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize font-medium">{item.leave_type}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(item.date_from)} - {formatDate(item.date_to)}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">
                      {item.remarks || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.status === "approved"
                            ? "default"
                            : item.status === "rejected"
                            ? "destructive"
                            : "secondary"
                        }
                        className="capitalize"
                      >
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {item.status === "pending" ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => handleOpenActionModal(item, "approved")}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground"
                          >
                            <Check className="h-4 w-4 mr-1" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleOpenActionModal(item, "rejected")}
                          >
                            <X className="h-4 w-4 mr-1" /> Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">
                          {item.admin_comment ? `Comment: ${item.admin_comment}` : "Reviewed"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Decision Dialog */}
      <Dialog open={!!selectedLeave} onOpenChange={(open) => !open && setSelectedLeave(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">
              {actionType} Leave Request
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to {actionType} the {selectedLeave?.leave_type} leave request for{" "}
              <strong>{selectedLeave?.profile?.full_name || "this employee"}</strong>?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label className="text-sm font-medium">Admin Comment (Optional)</label>
            <Textarea
              placeholder="Add a note or reason for this decision..."
              value={adminComment}
              onChange={(e) => setAdminComment(e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedLeave(null)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant={actionType === "approved" ? "default" : "destructive"}
              onClick={handleConfirmDecision}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                `Confirm ${actionType === "approved" ? "Approval" : "Rejection"}`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

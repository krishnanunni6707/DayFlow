"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar, CheckCircle2, Clock, XCircle } from "lucide-react";

export interface LeaveItem {
  id: string;
  leave_type: "paid" | "sick" | "unpaid";
  date_from: string;
  date_to: string;
  remarks?: string | null;
  status: "pending" | "approved" | "rejected";
  admin_comment?: string | null;
  created_at?: string;
}

interface LeaveListProps {
  requests: LeaveItem[];
  isLoading?: boolean;
}

export function LeaveList({ requests, isLoading }: LeaveListProps) {
  const getBadgeVariant = (status: string) => {
    switch (status) {
      case "approved":
        return "default";
      case "rejected":
        return "destructive";
      case "pending":
      default:
        return "secondary";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="h-3.5 w-3.5 mr-1" />;
      case "rejected":
        return <XCircle className="h-3.5 w-3.5 mr-1" />;
      case "pending":
      default:
        return <Clock className="h-3.5 w-3.5 mr-1" />;
    }
  };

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
          My Leave Requests
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="py-8 text-center text-muted-foreground">Loading your leave requests...</div>
        ) : requests.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">No leave requests found.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead>Admin Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium capitalize">
                      {item.leave_type} Leave
                    </TableCell>
                    <TableCell>{formatDate(item.date_from)}</TableCell>
                    <TableCell>{formatDate(item.date_to)}</TableCell>
                    <TableCell>
                      <Badge variant={getBadgeVariant(item.status)} className="capitalize flex items-center w-fit">
                        {getStatusIcon(item.status)}
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">
                      {item.remarks || "—"}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">
                      {item.admin_comment || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  CalendarClock,
  CalendarDays,
  Clock,
  MoreVertical,
  Stethoscope,
  Video,
  FileText,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RescheduleDialog } from "@/components/admin/reschedule-dialog";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateTimeLabel } from "@/lib/booking-reschedule";
import { useNotification } from "@/lib/notification-context";

interface AppointmentCardProps {
  appointment: {
    id: string;
    bookingId: number;
    customerId: number;
    patientName: string;
    doctorName: string;
    doctorId: number;
    service: string;
    date: string;
    time: string;
    status: string;
    zoomLink?: string | null;
    requestedDate?: string | null;
    requestedTime?: string | null;
    currentDateRaw?: string | null;
    currentTimeRaw?: string | null;
    previousDate?: string | null;
    previousTime?: string | null;
  };
  onRescheduleSuccess?: () => void;
}

export function AppointmentCard({
  appointment,
  onRescheduleSuccess,
}: AppointmentCardProps) {
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const router = useRouter();
  const { warning, error: notifyError, success: notifySuccess } = useNotification();
  const getStatusColor = (status: string) => {
    switch (status) {
      case "Upcoming":
        return "bg-info/20 text-info border-info/30 hover:bg-info/20";
      case "Pending Reschedule":
        return "bg-warning/20 text-warning border-warning/30 hover:bg-warning/20";
      case "Rescheduled":
        return "bg-primary/10 text-primary border-primary/20 hover:bg-primary/10";
      case "Completed":
        return "bg-green-100 text-green-700 border-green-200 hover:bg-green-100";
      case "Cancelled":
        return "bg-danger/20 text-danger border-danger/30 hover:bg-danger/20";
      default:
        return "bg-muted text-text-secondary border-border hover:bg-muted";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  const handlePrescription = () => {
    // Navigate to prescription page with booking and customer IDs as query params
    router.push(`/admin/prescriptions?bookingId=${appointment.bookingId}&customerId=${appointment.customerId}`);
  };

  const hasPendingRequest = appointment.status === "Pending Reschedule";
  const isRescheduled = appointment.status === "Rescheduled";

  const handleCancelAppointment = () => {
    if (
      appointment.status === "Cancelled" ||
      appointment.status === "Completed"
    ) {
      return;
    }
    setCancelReason("");
    setCancelDialogOpen(true);
  };

  const confirmCancelAppointment = async () => {
    setCancelDialogOpen(false);
    try {
      setIsCancelling(true);
      const res = await fetch("/api/booking/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booking_id: appointment.bookingId, reason: cancelReason }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        notifyError(json.error || "Failed to cancel appointment.");
        return;
      }

      onRescheduleSuccess?.();
    } catch (err) {
      notifyError("Failed to cancel appointment. Please try again.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <>
      <Card
        className={`shadow-sm hover:shadow-md transition-shadow duration-200 group overflow-hidden ${
          hasPendingRequest
            ? "border-warning/40 bg-warning/5"
            : isRescheduled
              ? "border-primary/30 bg-primary/5"
              : "border-border"
        }`}
      >
        <div
          className={`h-1 w-full ${
            hasPendingRequest
              ? "bg-warning"
              : isRescheduled
                ? "bg-primary"
                : "bg-transparent"
          }`}
        ></div>
        <CardContent className="p-5">
          <div className="flex justify-between items-start mb-4">
            <div className="flex gap-3">
              <Avatar className="h-10 w-10 border border-border/50 bg-muted text-primary font-medium">
                <AvatarFallback className="bg-primary/5">
                  {getInitials(appointment.patientName)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-text-primary leading-none mb-1.5 text-base">
                  {appointment.patientName}
                </h3>
                <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <span className="text-xs bg-muted px-1.5 py-0.5 rounded text-text-secondary font-medium">
                    #{appointment.id}
                  </span>
                  {appointment.service}
                </p>
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 -mr-2 text-text-muted opacity-100"
                >
                  <span className="sr-only">Open menu</span>
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[180px]">
                <DropdownMenuLabel>Options</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="cursor-pointer"
                  onClick={() => router.push(`/admin/customers/${appointment.customerId}`)}
                >
                  View Patient Details
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => setIsRescheduleOpen(true)}
                >
                  Reschedule Appointment
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer text-destructive focus:text-destructive"
                  onClick={() => {
                    if (!isCancelling) void handleCancelAppointment();
                  }}
                >
                  {isCancelling ? "Cancelling..." : "Cancel Appointment"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-muted/50 rounded-lg p-3 border border-border/50 mb-4">
            <div className="flex items-start gap-2.5">
              <CalendarDays className="h-4 w-4 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-text-muted font-medium mb-0.5">
                  Date & Time
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {appointment.date}
                </p>
                <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {appointment.time}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Stethoscope className="h-4 w-4 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-text-muted font-medium mb-0.5">
                  Assigned Doctor
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {appointment.doctorName}
                </p>
              </div>
            </div>
          </div>

          {hasPendingRequest && (
            <div className="mb-4 rounded-lg border border-warning/20 bg-warning/10 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-warning">
                Requested Reschedule
              </p>
              <p className="mt-1 text-sm font-medium text-text-primary">
                {formatDateTimeLabel(
                  appointment.requestedDate,
                  appointment.requestedTime,
                )}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Current booking:{" "}
                {formatDateTimeLabel(
                  appointment.currentDateRaw || appointment.date,
                  appointment.currentTimeRaw || appointment.time,
                )}
              </p>
            </div>
          )}

          {isRescheduled && (
            <div className="mb-4 rounded-lg border border-primary/20 bg-primary/10 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                Rescheduled
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Previous:{" "}
                {formatDateTimeLabel(
                  appointment.previousDate,
                  appointment.previousTime,
                )}
              </p>
              <p className="mt-1 text-sm font-medium text-text-primary">
                Current:{" "}
                {formatDateTimeLabel(
                  appointment.currentDateRaw || appointment.date,
                  appointment.currentTimeRaw || appointment.time,
                )}
              </p>
            </div>
          )}

          <div className="flex flex-col gap-3 mt-auto">
            <Badge
              className={`${getStatusColor(appointment.status)} text-xs px-2.5 py-0.5 font-medium w-fit`}
            >
              {appointment.status === "Pending Reschedule"
                ? "Reschedule Requested"
                : appointment.status}
            </Badge>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 h-8 text-xs font-medium"
                onClick={handlePrescription}
              >
                <FileText className="h-3.5 w-3.5" />
                Prescription
              </Button>
              
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 h-8 text-xs font-medium border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300"
                onClick={() => {
                  if (appointment.zoomLink) {
                    window.open(appointment.zoomLink, "_blank");
                  } else {
                    warning("Demo: Joining meeting...");
                  }
                }}
              >
                <Video className="h-3.5 w-3.5" />
                Join Meeting
              </Button>
              
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 h-8 text-xs font-medium"
                onClick={() => setIsRescheduleOpen(true)}
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Reschedule
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <RescheduleDialog
        open={isRescheduleOpen}
        onOpenChange={setIsRescheduleOpen}
        appointment={appointment}
        onSuccess={onRescheduleSuccess}
      />

      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Appointment</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">
              You are about to cancel <span className="font-medium text-text-primary">{appointment.patientName}</span>&apos;s appointment. This cannot be undone.
            </p>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-text-primary">Reason for cancellation</label>
              <Textarea
                placeholder="Enter reason for cancelling this appointment..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Keep Appointment
            </Button>
            <Button variant="destructive" disabled={isCancelling} onClick={confirmCancelAppointment}>
              {isCancelling ? "Cancelling..." : "Cancel Appointment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

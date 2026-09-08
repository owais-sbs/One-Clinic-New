import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, CalendarClock, Clock, FileUp, Video } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DoctorRescheduleDialog } from "@/components/doctor/reschedule-dialog";
import { formatDateTimeLabel, formatDisplayTime } from "@/lib/booking-reschedule";

interface DoctorAppointmentCardProps {
  appointment: {
    id: string;
    bookingId: number;
    customerId: number;
    patientName: string;
    service: string;
    date?: string;
    time: string;
    status: string;
    isNext?: boolean;
    hasPrescription?: boolean;
    requestedDate?: string | null;
    requestedTime?: string | null;
    currentDate?: string | null;
    currentTime?: string | null;
    previousDate?: string | null;
    previousTime?: string | null;
    meetingLink?: string | null;
  };
  onRescheduleSuccess?: () => void;
}

export function DoctorAppointmentCard({
  appointment,
  onRescheduleSuccess,
}: DoctorAppointmentCardProps) {
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const getStatusColor = (status: string) => {
    switch (status) {
      case "In Progress":
        return "bg-primary/10 text-primary border-primary/20";
      case "Waiting":
        return "bg-warning/20 text-warning border-warning/30";
      case "Scheduled":
        return "bg-info/20 text-info border-info/30";
      case "Reschedule Requested":
        return "bg-warning/20 text-warning border-warning/30";
      case "Rescheduled":
        return "bg-primary/10 text-primary border-primary/20";
      default:
        return "bg-muted text-text-secondary border-border";
    }
  };

  const hasPendingRequest = appointment.status === "Reschedule Requested";
  const isRescheduled = appointment.status === "Rescheduled";

  return (
    <>
      <Card
        className={`overflow-hidden transition-all duration-200 ${
          appointment.isNext
            ? "border-primary ring-1 ring-primary/20 shadow-md"
            : hasPendingRequest
              ? "border-warning/40 bg-warning/5 shadow-sm hover:shadow-md"
              : isRescheduled
                ? "border-primary/30 bg-primary/5 shadow-sm hover:shadow-md"
                : "border-border shadow-sm hover:shadow-md"
        }`}
      >
        {appointment.isNext && (
          <div className="bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground flex justify-between items-center">
            <span>UPCOMING NEXT</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> In 15 mins
            </span>
          </div>
        )}
        <CardContent className="p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-semibold text-lg text-text-primary mb-1">
                {appointment.patientName}
              </h3>
              <p className="text-sm text-muted-foreground">
                {appointment.service}
              </p>
            </div>
            <Badge
              className={`px-2.5 py-0.5 text-xs font-medium ${getStatusColor(appointment.status)}`}
            >
              {appointment.status}
            </Badge>
          </div>

          <div className="flex items-center gap-4 bg-muted p-3 rounded-lg border border-border/50 mb-5 text-sm text-text-secondary">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-primary" />
              <span className="font-medium">Today</span>
            </div>
            <div className="h-4 w-px bg-border"></div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" />
              <span className="font-medium">
                {formatDisplayTime(appointment.time) || appointment.time}
              </span>
            </div>
          </div>

          {hasPendingRequest && (
            <div className="mb-5 rounded-lg border border-warning/20 bg-warning/10 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-warning">
                Requested Reschedule
              </p>
              <p className="mt-1 text-sm font-medium text-text-primary">
                {formatDateTimeLabel(
                  appointment.requestedDate,
                  appointment.requestedTime,
                )}
              </p>
            </div>
          )}

          {isRescheduled && (
            <div className="mb-5 rounded-lg border border-primary/20 bg-primary/10 p-3">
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
                  appointment.currentDate || appointment.date,
                  appointment.currentTime || appointment.time,
                )}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant={appointment.isNext ? "default" : "outline"}
              className={`w-full gap-2 ${appointment.isNext ? "shadow-sm" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                if (!appointment.meetingLink) {
                  alert("Meeting link not available");
                  return;
                }
                window.open(appointment.meetingLink, "_blank");
              }}
            >
              <Video className="h-4 w-4" />
              Join Meeting
            </Button>
            <Button
              variant="outline"
              className="w-full gap-2 text-text-secondary"
              onClick={() => setIsRescheduleOpen(true)}
            >
              <CalendarClock className="h-4 w-4" />
              Reschedule
            </Button>
          </div>
          {!appointment.hasPrescription && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full gap-2 text-xs text-muted-foreground mt-1"
              asChild
            >
              <Link
                href={`/doctor/prescriptions?bookingId=${appointment.bookingId}&customerId=${appointment.customerId}`}
              >
                <FileUp className="h-3.5 w-3.5" />
                Upload Rx
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>

      <DoctorRescheduleDialog
        open={isRescheduleOpen}
        onOpenChange={setIsRescheduleOpen}
        appointment={{
          id: appointment.id,
          bookingId: appointment.bookingId,
          patientName: appointment.patientName,
          service: appointment.service,
          date: appointment.date || 'Today',
          time: appointment.time,
          status: appointment.status,
        }}
        onSuccess={onRescheduleSuccess}
      />
    </>
  );
}

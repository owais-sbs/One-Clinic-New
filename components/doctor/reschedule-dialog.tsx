"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, CheckCircle2, Clock } from "lucide-react";

interface DoctorRescheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: {
    id: string;
    bookingId?: number;
    patientName: string;
    service: string;
    date: string;
    time: string;
    status: string;
  };
  onSuccess?: () => void;
}

const timeSlots = [
  "09:00 AM",
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "01:00 PM",
  "01:30 PM",
  "02:00 PM",
  "02:30 PM",
  "03:00 PM",
  "03:30 PM",
  "04:00 PM",
  "04:30 PM",
];

export function DoctorRescheduleDialog({
  open,
  onOpenChange,
  appointment,
  onSuccess,
}: DoctorRescheduleDialogProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [reason, setReason] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const proposedDate = selectedDate
        ? selectedDate.toISOString().slice(0, 10)
        : undefined;

      const res = await fetch('/api/booking/request-reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: appointment.bookingId,
          proposed_date: proposedDate,
          proposed_time: selectedTime || undefined,
          reason: reason || undefined,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        setError(result.error || 'Failed to submit request. Please try again.');
        return;
      }

      setIsSuccess(true);
      onSuccess?.();
      setTimeout(() => {
        setIsSuccess(false);
        setSelectedDate(undefined);
        setSelectedTime("");
        setReason("");
        onOpenChange(false);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'An error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = selectedDate && selectedTime;

  const formatDate = (d?: Date) =>
    d
      ? d.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden">
        {isSuccess ? (
          <div className="flex flex-col items-center justify-center p-10 text-center gap-4">
            <div className="bg-success/10 h-16 w-16 rounded-full flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-text-primary">
                Request Submitted
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Reschedule request for{" "}
                <span className="font-medium">{appointment.patientName}</span>{" "}
                has been sent to the admin.
              </p>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader className="px-6 pt-6 pb-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                  <CalendarDays className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <DialogTitle className="text-base">
                    Request Reschedule
                  </DialogTitle>
                  <DialogDescription className="text-xs mt-0.5">
                    Propose a new schedule for admin approval.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              {/* Current appointment info */}
              <div className="rounded-lg bg-muted/40 border border-border p-3 space-y-1">
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
                  Current Appointment
                </p>
                <div className="flex items-center justify-between mt-2">
                  <div>
                    <p className="font-semibold text-text-primary">
                      {appointment.patientName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {appointment.service} · {appointment.id}
                    </p>
                  </div>
                  <Badge className="bg-warning/20 text-warning shadow-none text-xs">
                    {appointment.date} · {appointment.time}
                  </Badge>
                </div>
              </div>

              {/* Date picker */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-text-primary">
                  Proposed New Date
                </Label>
                <div className="flex justify-center border border-border rounded-lg bg-white p-2">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    className="rounded-md"
                    disabled={(date) => date < new Date()}
                  />
                </div>
              </div>

              {/* Time Picker */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-text-primary">
                  Proposed New Time
                </Label>
                <Select value={selectedTime} onValueChange={setSelectedTime}>
                  <SelectTrigger className="w-full border-border">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <SelectValue placeholder="Select a time slot" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {timeSlots.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Summary preview */}
              {(selectedDate || selectedTime) && (
                <div className="rounded-lg bg-primary-light border border-primary/20 p-3 text-sm text-primary space-y-0.5">
                  <p className="font-semibold text-xs uppercase tracking-wide text-primary/70">
                    Proposed Schedule
                  </p>
                  <p className="font-medium text-text-primary">
                    {formatDate(selectedDate) ?? "—"} &nbsp;·&nbsp;{" "}
                    {selectedTime || "—"}
                  </p>
                </div>
              )}

              {/* Optional reason */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-text-primary">
                  Reason{" "}
                  <span className="text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Textarea
                  placeholder="E.g., unavailable due to emergency surgery..."
                  className="resize-none min-h-[80px] border-border"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter className="px-6 py-4 border-t border-border bg-muted/20 flex gap-2">
              {error && (
                <p className="text-sm text-red-500 col-span-2 mb-2">{error}</p>
              )}
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 shadow-sm"
                onClick={handleSubmit}
                disabled={!canSubmit || isSubmitting}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

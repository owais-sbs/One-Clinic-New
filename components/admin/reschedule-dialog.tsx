"use client";

import { useState, useEffect } from "react";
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
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock, Info } from "lucide-react";
import { formatDateTimeLabel, normalizeTimeValue } from "@/lib/booking-reschedule";
import { useNotification } from "@/lib/notification-context";

interface TimeSlot {
  start_time: string;
  end_time: string;
  available: boolean;
}

interface RescheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: {
    id: string;
    bookingId: number;
    patientName: string;
    doctorName: string;
    doctorId: number;
    date: string;
    time: string;
    requestedDate?: string;
    requestedTime?: string;
    currentDateRaw?: string | null;
    currentTimeRaw?: string | null;
    previousDate?: string | null;
    previousTime?: string | null;
  };
  onSuccess?: () => void;
}

export function RescheduleDialog({
  open,
  onOpenChange,
  appointment,
  onSuccess,
}: RescheduleDialogProps) {
  const { warning, error: notifyError, success: notifySuccess } = useNotification();
  const [date, setDate] = useState<Date | undefined>(
    appointment.requestedDate
      ? new Date(appointment.requestedDate)
      : undefined,
  );
  const [selectedTime, setSelectedTime] = useState("");
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch time slots when date changes
  useEffect(() => {
    if (date && appointment.doctorId) {
      fetchTimeSlots();
    } else {
      setTimeSlots([]);
      setSelectedTime("");
    }
  }, [date, appointment.doctorId]);

  useEffect(() => {
    if (!open) return;
    setDate(appointment.requestedDate ? new Date(appointment.requestedDate) : undefined);
    setSelectedTime(normalizeTimeValue(appointment.requestedTime) || "");
  }, [appointment.requestedDate, appointment.requestedTime, open]);

  const fetchTimeSlots = async () => {
    if (!date) return;

    setLoadingSlots(true);
    try {
      // Format date as YYYY-MM-DD in local timezone
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      const response = await fetch(
        `/api/booking/available-slots?doctor_id=${appointment.doctorId}&date=${dateStr}`
      );
      
      if (response.ok) {
        const result = await response.json();
        setTimeSlots(result.data || []);
      } else {
        setTimeSlots([]);
      }
    } catch (error) {
      console.error('Failed to fetch time slots:', error);
      setTimeSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const handleSave = async () => {
    if (!date || !selectedTime) {
      warning('Please select both date and time');
      return;
    }

    setIsSubmitting(true);
    try {
      // Format date as YYYY-MM-DD
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      // Find the selected time slot to get end time
      const slot = timeSlots.find(s => s.start_time === selectedTime);
      if (!slot) {
        warning('Invalid time slot selected');
        return;
      }

      const response = await fetch('/api/booking/reschedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          booking_id: appointment.bookingId,
          new_date: dateStr,
          new_time: selectedTime,
          new_end_time: slot.end_time,
          changed_by: 'Admin', // You can replace this with actual admin name
          reason: 'Approved doctor reschedule request',
        }),
      });

      if (response.ok) {
        notifySuccess('Appointment rescheduled successfully!');
        onOpenChange(false);
        if (onSuccess) {
          onSuccess();
        }
      } else {
        const err = await response.json();
        notifyError(`Failed to reschedule: ${err.message || err.error}`);
      }
    } catch (err) {
      console.error('Reschedule error:', err);
      notifyError('Failed to reschedule appointment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPastDate = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] flex flex-col overflow-hidden p-0">
        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-6">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Select a new date and time for {appointment.patientName}'s
              appointment with {appointment.doctorName}.
            </DialogDescription>
          </DialogHeader>
          {appointment.requestedDate && (
            <div className="mx-2 mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20 flex gap-3 items-start">
              <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-primary uppercase tracking-wide">
                  Reschedule Request
                </p>
                <p className="text-sm text-text-primary leading-tight">
                  Showing the date and time requested for reschedule.
                </p>
                <p className="text-xs text-text-secondary">
                  Requested:{" "}
                  {formatDateTimeLabel(
                    appointment.requestedDate,
                    appointment.requestedTime,
                  )}
                </p>
              </div>
            </div>
          )}
          <div className="grid gap-6 py-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Select New Date</Label>
              <div className="flex justify-center p-3 border rounded-md bg-white">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  disabled={(date) => isPastDate(date)}
                  className="rounded-md"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Select New Time</Label>
              {!date ? (
                <div className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/50">
                  Please select a date first
                </div>
              ) : loadingSlots ? (
                <div className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/50 flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                  Loading available slots...
                </div>
              ) : timeSlots.length === 0 ? (
                <div className="text-sm text-muted-foreground p-3 border rounded-md bg-muted/50">
                  No available time slots for this date
                </div>
              ) : (
                <Select
                  value={selectedTime}
                  onValueChange={setSelectedTime}
                >
                  <SelectTrigger className="w-full">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <SelectValue placeholder="Select a time" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {timeSlots.map((slot) => (
                      <SelectItem
                        key={slot.start_time}
                        value={slot.start_time}
                        disabled={!slot.available}
                      >
                        {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                        {!slot.available && ' (Booked)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="bg-muted p-3 rounded-md border text-sm flex flex-col gap-1">
              <p className="text-muted-foreground">Current booking:</p>
              <p className="font-medium text-text-primary text-xs">
                {formatDateTimeLabel(
                  appointment.currentDateRaw || appointment.date,
                  appointment.currentTimeRaw || appointment.time,
                )}
              </p>
              {appointment.previousDate && (
                <p className="text-xs text-muted-foreground">
                  Previous booking:{" "}
                  {formatDateTimeLabel(
                    appointment.previousDate,
                    appointment.previousTime,
                  )}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Sticky footer */}
        <DialogFooter className="sticky bottom-0 bg-white border-t px-6 pt-4 pb-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="shadow-sm"
            disabled={!date || !selectedTime || isSubmitting}
          >
            {isSubmitting ? 'Rescheduling...' : 'Confirm Reschedule'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

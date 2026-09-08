"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock, Loader2, AlertTriangle, Copy, ExternalLink, Send } from "lucide-react";
import { useNotification } from "@/lib/notification-context";

interface Customer {
  id?: number;
  name: string;
  mobile: string;
  email?: string | null;
}

interface Service {
  id: number;
  service_name: string;
}

interface DoctorService {
  service_id: number;
  fee: number;
  service_name: string;
}

interface Doctor {
  id: number;
  doctor_name: string;
  specialization: string;
  status: boolean;
  services: DoctorService[];
}

interface TimeSlot {
  start_time: string;
  end_time: string;
  available: boolean;
}

interface BookAppointmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onSuccess?: (keepOpen?: boolean) => void;
}

function splitCustomerName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" "),
  };
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":");
  const hour = parseInt(hours, 10);
  const hour12 = hour % 12 || 12;
  const ampm = hour >= 12 ? "PM" : "AM";
  return `${hour12}:${minutes} ${ampm}`;
}

async function readJsonResponse(response: Response) {
  const text = await response.text();
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    const isHtml = text.trimStart().startsWith("<");
    return {
      success: false,
      error: isHtml
        ? `Server returned an HTML error page (${response.status}). Please check the booking API logs.`
        : text,
    };
  }
}

export function BookAppointmentModal({
  open,
  onOpenChange,
  customer,
  onSuccess,
}: BookAppointmentModalProps) {
  const router = useRouter();
  const { warning, error: notifyError, success: notifySuccess } = useNotification();
  const [services, setServices] = useState<Service[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState("Pending");
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState<{
    id: number;
    reference: string;
    meetingLink: string | null;
    whatsappSent: boolean;
    whatsappError?: string;
  } | null>(null);
  const [isRetryingWhatsApp, setIsRetryingWhatsApp] = useState(false);

  const nameParts = useMemo(
    () => splitCustomerName(customer?.name || ""),
    [customer?.name],
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    void fetchServices();
  }, [open]);

  useEffect(() => {
    if (!open || !selectedServiceId) {
      setDoctors([]);
      setSelectedDoctorId("");
      setSelectedDate(undefined);
      setSelectedTime("");
      setTimeSlots([]);
      return;
    }

    void fetchDoctorsByService(selectedServiceId);
  }, [open, selectedServiceId]);

  useEffect(() => {
    if (!open || !selectedDoctorId || !selectedDate) {
      setTimeSlots([]);
      setSelectedTime("");
      return;
    }

    void fetchTimeSlots(selectedDoctorId, selectedDate);
  }, [open, selectedDoctorId, selectedDate]);

  const fetchServices = async () => {
    try {
      setLoadingServices(true);
      const response = await fetch("/api/services/list");
      const result = await readJsonResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.details || result.error || "Failed to fetch services");
      }

      setServices(result.data || []);
    } catch (err) {
      console.error("Failed to fetch services:", err);
      notifyError("Failed to load services. Please try again.");
    } finally {
      setLoadingServices(false);
    }
  };

  const fetchDoctorsByService = async (serviceId: string) => {
    try {
      setLoadingDoctors(true);
      const response = await fetch(`/api/doctor/getall?service_id=${serviceId}`);
      const result = await readJsonResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.details || result.error || "Failed to fetch doctors");
      }

      const activeDoctors = (result.data || []).filter(
        (doctor: Doctor) => doctor.status === true,
      );
      setDoctors(activeDoctors);
    } catch (err) {
      console.error("Failed to fetch doctors:", err);
      setDoctors([]);
      notifyError("Failed to load doctors for this service.");
    } finally {
      setLoadingDoctors(false);
    }
  };

  const fetchTimeSlots = async (doctorId: string, date: Date) => {
    try {
      setLoadingSlots(true);
      const response = await fetch(
        `/api/booking/available-slots?doctor_id=${doctorId}&date=${formatDate(date)}`,
      );
      const result = await readJsonResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.details || result.error || "Failed to fetch time slots");
      }

      setTimeSlots(result.data || []);
    } catch (err) {
      console.error("Failed to fetch time slots:", err);
      setTimeSlots([]);
      notifyError("Failed to load available time slots.");
    } finally {
      setLoadingSlots(false);
    }
  };

  const resetForm = () => {
    setSelectedServiceId("");
    setSelectedDoctorId("");
    setSelectedDate(undefined);
    setSelectedTime("");
    setSelectedPaymentStatus("Pending");
    setDoctors([]);
    setTimeSlots([]);
    setBookingResult(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleServiceChange = (value: string) => {
    setSelectedServiceId(value);
    setSelectedDoctorId("");
    setSelectedDate(undefined);
    setSelectedTime("");
    setTimeSlots([]);
  };

  const handleDoctorChange = (value: string) => {
    setSelectedDoctorId(value);
    setSelectedDate(undefined);
    setSelectedTime("");
    setTimeSlots([]);
  };

  const handleDateChange = (date: Date | undefined) => {
    setSelectedDate(date);
    setSelectedTime("");
    setTimeSlots([]);
  };

  const isPastDate = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const handleSubmit = async () => {
    if (!customer) {
      warning("Customer details are missing.");
      return;
    }

    if (!selectedServiceId || !selectedDoctorId || !selectedDate || !selectedTime) {
      warning("Please select the service, doctor, date, and time slot.");
      return;
    }

    const slot = timeSlots.find((item) => item.start_time === selectedTime);
    if (!slot) {
      warning("Please choose a valid time slot.");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await fetch("/api/booking/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          first_name: nameParts.firstName,
          last_name: nameParts.lastName,
          email: customer.email?.trim() || null,
          phone: customer.mobile,
          customer_id: customer.id,
          patient_flow: "existing",
          doctor_id: selectedDoctorId,
          service_id: selectedServiceId,
          appointment_date: formatDate(selectedDate),
          appointment_time: slot.start_time,
          appointment_end_time: slot.end_time,
          payment_status: selectedPaymentStatus,
        }),
      });

      const result = await readJsonResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.details || result.error || "Failed to create booking");
      }

      if (result.whatsappSent) {
        notifySuccess(`Appointment booked successfully. Reference: ${result.data.booking_reference}`);
        handleOpenChange(false);
        onSuccess?.(false);
        router.refresh();
      } else {
        // Trigger status update immediately in parent (keeps modal open)
        onSuccess?.(true);
        setBookingResult({
          id: result.data.booking.id,
          reference: result.data.booking_reference,
          meetingLink: result.data.booking.meeting_link,
          whatsappSent: false,
          whatsappError: result.whatsappError || "Connection failed",
        });
        warning(`Booking created (Ref: ${result.data.booking_reference}), but WhatsApp notification failed.`);
      }
    } catch (err: unknown) {
      console.error("Failed to create booking:", err);
      const message =
        err instanceof Error ? err.message : "Failed to create appointment.";
      notifyError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryWhatsApp = async () => {
    if (!bookingResult) return;

    try {
      setIsRetryingWhatsApp(true);
      const response = await fetch(`/api/booking/${bookingResult.id}/resend`, {
        method: "POST",
      });
      const result = await readJsonResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to send WhatsApp message");
      }

      notifySuccess("WhatsApp message sent successfully!");
      handleOpenChange(false);
      onSuccess?.(false);
      router.refresh();
    } catch (err: unknown) {
      console.error("Failed to retry WhatsApp:", err);
      notifyError(err instanceof Error ? err.message : "Failed to send WhatsApp message.");
    } finally {
      setIsRetryingWhatsApp(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
        {bookingResult ? (
          <div className="space-y-6 py-4">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="p-3 bg-amber-50 text-amber-500 rounded-full">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <DialogTitle className="text-lg font-semibold text-text-primary">
                Booking Created, WhatsApp Failed
              </DialogTitle>
              <p className="text-sm text-text-muted max-w-md">
                The appointment has been successfully scheduled in the database under reference{" "}
                <span className="font-semibold text-text-primary">{bookingResult.reference}</span>,
                but we couldn't send the WhatsApp confirmation.
              </p>
              {customer?.email && (
                <p className="text-xs text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full font-medium">
                  A fallback confirmation email was sent to {customer.email}.
                </p>
              )}
            </div>

            <div className="border border-border rounded-lg p-4 bg-bg-muted space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-muted font-medium">Doctor:</span>
                <span className="text-text-primary font-semibold">
                  {doctors.find((d) => String(d.id) === selectedDoctorId)?.doctor_name || "Doctor"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-muted font-medium">Service:</span>
                <span className="text-text-primary font-semibold">
                  {services.find((s) => String(s.id) === selectedServiceId)?.service_name || "Service"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-muted font-medium">When:</span>
                <span className="text-text-primary font-semibold">
                  {selectedDate?.toLocaleDateString()} at {formatTime(selectedTime)}
                </span>
              </div>
            </div>

            {bookingResult.meetingLink && (
              <div className="space-y-2">
                <Label>Zoom Join Link (Share manually with patient)</Label>
                <div className="flex gap-2">
                  <Input value={bookingResult.meetingLink} readOnly className="bg-bg-muted text-sm font-mono" />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      if (bookingResult.meetingLink) {
                        navigator.clipboard.writeText(bookingResult.meetingLink);
                        notifySuccess("Zoom link copied to clipboard!");
                      }
                    }}
                    title="Copy Link"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    asChild
                    title="Open Link"
                  >
                    <a href={bookingResult.meetingLink} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                className="flex-1 gap-2 bg-teal-500 hover:bg-teal-600"
                onClick={handleRetryWhatsApp}
                disabled={isRetryingWhatsApp}
              >
                {isRetryingWhatsApp ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Retrying WhatsApp...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Retry WhatsApp Notification
                  </>
                )}
              </Button>
              <Button
                variant="secondary"
                className="w-full sm:w-auto"
                onClick={() => {
                  handleOpenChange(false);
                  onSuccess?.(false);
                  router.refresh();
                }}
              >
                Done & Close
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Book Appointment</DialogTitle>
              <DialogDescription>
                Create a booking for {customer?.name || "this customer"} using the
                current service, doctor, and slot setup from Supabase.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 py-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Customer Name</Label>
                  <Input value={customer?.name || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={customer?.email || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={customer?.mobile || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="payment-status">Payment Status</Label>
                  <Select
                    value={selectedPaymentStatus}
                    onValueChange={setSelectedPaymentStatus}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="payment-status">
                      <SelectValue placeholder="Select payment status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="Upi">UPI</SelectItem>
                      <SelectItem value="Neft">NEFT</SelectItem>
                      <SelectItem value="Free">Free</SelectItem>
                      <SelectItem value="Failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="service">Service</Label>
                  <Select
                    value={selectedServiceId}
                    onValueChange={handleServiceChange}
                    disabled={loadingServices || isSubmitting}
                  >
                    <SelectTrigger id="service">
                      <SelectValue
                        placeholder={loadingServices ? "Loading services..." : "Select a service"}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((service) => (
                        <SelectItem key={service.id} value={String(service.id)}>
                          {service.service_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="doctor">Doctor</Label>
                  <Select
                    value={selectedDoctorId}
                    onValueChange={handleDoctorChange}
                    disabled={!selectedServiceId || loadingDoctors || isSubmitting}
                  >
                    <SelectTrigger id="doctor">
                      <SelectValue
                        placeholder={
                          loadingDoctors
                            ? "Loading doctors..."
                            : selectedServiceId
                              ? "Select a doctor"
                              : "Select a service first"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {doctors.map((doctor) => (
                        <SelectItem key={doctor.id} value={String(doctor.id)}>
                          {doctor.doctor_name}
                          {doctor.specialization ? ` - ${doctor.specialization}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-[auto,1fr]">
                <div className="space-y-2">
                  <Label>Select Date</Label>
                  <div className="rounded-md border bg-white p-3">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={handleDateChange}
                      disabled={(date) => isPastDate(date) || !selectedDoctorId}
                      className="rounded-md"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="time-slot">Time Slot</Label>
                  {!selectedDoctorId ? (
                    <div className="rounded-md border bg-muted/50 p-3 text-sm text-muted-foreground">
                      Select a doctor before choosing a date and slot.
                    </div>
                  ) : !selectedDate ? (
                    <div className="rounded-md border bg-muted/50 p-3 text-sm text-muted-foreground">
                      Select a date to load available slots.
                    </div>
                  ) : loadingSlots ? (
                    <div className="flex items-center gap-2 rounded-md border bg-muted/50 p-3 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading available slots...
                    </div>
                  ) : timeSlots.filter((slot) => slot.available).length === 0 ? (
                    <div className="rounded-md border bg-muted/50 p-3 text-sm text-muted-foreground">
                      No available slots for this date.
                    </div>
                  ) : (
                    <Select
                      value={selectedTime}
                      onValueChange={setSelectedTime}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger id="time-slot">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <SelectValue placeholder="Select a time slot" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots
                          .filter((slot) => slot.available)
                          .map((slot) => (
                            <SelectItem key={slot.start_time} value={slot.start_time}>
                              {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                className="bg-teal-500 hover:bg-teal-600"
                disabled={
                  isSubmitting ||
                  !customer ||
                  !selectedServiceId ||
                  !selectedDoctorId ||
                  !selectedDate ||
                  !selectedTime
                }
              >
                {isSubmitting ? "Booking..." : "Book Appointment"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

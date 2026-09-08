"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useNotification } from "@/lib/notification-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
  Loader2,
  Send,
  Pencil,
  CalendarPlus,
  Video,
  VideoOff,
  ClipboardList,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  FolderOpen,
  ExternalLink,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

interface Customer {
  id: number;
  name: string;
  email: string;
  mobile: string;
  address?: string;
  age?: number;
  gender?: string;
  status: boolean;
  date_of_birth?: string;
}

interface Booking {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  doctor_id: number;
  doctor_name: string;
  service_name: string;
  appointment_date: string;
  appointment_time: string;
  appointment_end_time: string | null;
  booking_status: string | null;
  payment_status: string | null;
  meeting_link: string | null;
  notes: string | null;
  created_at: string;
  reschedule_logs?: RescheduleLog[];
}

interface RescheduleLog {
  id: number;
  booking_id: number;
  old_date: string | null;
  old_time: string | null;
  new_date: string | null;
  new_time: string | null;
  changed_by: string | null;
  reason: string | null;
  created_at: string;
}

interface Prescription {
  id: number;
  booking_id: number;
  customer_id: number;
  doctor_id: number;
  prescription_file?: string;
  prescription_pdf_url?: string | null;
  notes?: string;
  complaints?: string;
  created_at: string;
  bookings?: {
    appointment_date: string;
    appointment_time: string;
    doctors?: { doctor_name: string };
  };
}

function getMedicineSectionLines(prescriptionFile: string): string[] {
  if (!prescriptionFile?.trim()) return [];
  const beforeNotes =
    prescriptionFile.split(/\n\s*Additional Instructions\s*:/i)[0] ?? prescriptionFile;
  return beforeNotes
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .map((l) => {
      if (l.includes(" | ")) {
        const parts = l.split(" | ");
        const name = parts[0] || "";
        const dosage = parts[1] || "";
        const tr = parts[2] || "";
        const freq = parts[3] || "";
        const dur = parts[4] || "";
        
        const details = [];
        if (dosage) details.push(`Dosage: ${dosage}`);
        if (tr && tr !== 'None' && tr !== 'N/A') details.push(tr);
        if (freq) details.push(freq);
        if (dur) details.push(dur);
        
        return `${name} ${details.length > 0 ? `(${details.join(', ')})` : ''}`;
      }
      
      const lineRe = /^\d+[\.\)]\s*(.+?)\s*-\s*(.+?),\s*(.+?),\s*for\s*(.+)$/;
      const m = l.match(lineRe);
      if (m) {
        const [, name, quantity, freqPart, durPart] = m;
        const details = [];
        if (quantity) details.push(`Dosage: ${quantity.trim()}`);
        details.push("After Food");
        if (freqPart) details.push(freqPart.trim());
        if (durPart) details.push(durPart.trim());
        
        const numMatch = l.match(/^\d+[\.\)]\s*/);
        const numPrefix = numMatch ? numMatch[0] : "";
        return `${numPrefix}${name.trim()} (${details.join(', ')})`;
      }
      
      return l;
    });
}

interface ActivityEvent {
  id: string;
  type:
    | "booking_created"
    | "meeting_started"
    | "prescription_added"
    | "meeting_ended"
    | "booking_cancelled"
    | "booking_rescheduled"
    | "booking_completed";
  timestamp: string;
  bookingRef?: string | null;
  doctorName?: string;
  serviceName?: string;
  bookingStatus?: string | null;
}

function buildActivityTimeline(
  bookings: Booking[],
  prescriptions: Prescription[]
): ActivityEvent[] {
  const events: ActivityEvent[] = [];

  for (const b of bookings) {
    events.push({
      id: `booking-created-${b.id}`,
      type: "booking_created",
      timestamp: b.created_at,
      bookingRef: b.booking_reference,
      doctorName: b.doctor_name,
      serviceName: b.service_name,
      bookingStatus: b.booking_status,
    });

    if (b.reschedule_logs && b.reschedule_logs.length > 0) {
      for (const log of b.reschedule_logs) {
        events.push({
          id: `reschedule-${log.id}`,
          type: "booking_rescheduled",
          timestamp: log.created_at,
          bookingRef: b.booking_reference,
          doctorName: b.doctor_name,
          serviceName: b.service_name,
        });
      }
    }

    const apptDateTime = new Date(`${b.appointment_date}T${b.appointment_time}`);

    if (
      b.booking_status === "completed" ||
      b.booking_status === "in-progress" ||
      b.meeting_link
    ) {
      events.push({
        id: `meeting-started-${b.id}`,
        type: "meeting_started",
        timestamp: apptDateTime.toISOString(),
        bookingRef: b.booking_reference,
        doctorName: b.doctor_name,
        serviceName: b.service_name,
      });
    }

    if (b.booking_status === "completed" && b.appointment_end_time) {
      const endDateTime = new Date(`${b.appointment_date}T${b.appointment_end_time}`);
      events.push({
        id: `meeting-ended-${b.id}`,
        type: "meeting_ended",
        timestamp: endDateTime.toISOString(),
        bookingRef: b.booking_reference,
        doctorName: b.doctor_name,
        serviceName: b.service_name,
      });
    } else if (b.booking_status === "completed") {
      const endDateTime = new Date(apptDateTime.getTime() + 30 * 60 * 1000);
      events.push({
        id: `meeting-ended-${b.id}`,
        type: "meeting_ended",
        timestamp: endDateTime.toISOString(),
        bookingRef: b.booking_reference,
        doctorName: b.doctor_name,
        serviceName: b.service_name,
      });
    }

    if (b.booking_status === "completed") {
      events.push({
        id: `booking-completed-${b.id}`,
        type: "booking_completed",
        timestamp: b.appointment_date + "T23:59:00",
        bookingRef: b.booking_reference,
        doctorName: b.doctor_name,
        serviceName: b.service_name,
      });
    }

    if (b.booking_status === "cancelled") {
      events.push({
        id: `booking-cancelled-${b.id}`,
        type: "booking_cancelled",
        timestamp: b.appointment_date + "T00:00:00",
        bookingRef: b.booking_reference,
        doctorName: b.doctor_name,
        serviceName: b.service_name,
      });
    }
  }

  for (const p of prescriptions) {
    events.push({
      id: `prescription-${p.id}`,
      type: "prescription_added",
      timestamp: p.created_at,
      doctorName: p.bookings?.doctors?.doctor_name,
    });
  }

  return events.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

const EVENT_CONFIG: Record<
  ActivityEvent["type"],
  { label: string; icon: React.ElementType; color: string; dot: string }
> = {
  booking_created: {
    label: "Booking Created",
    icon: CalendarPlus,
    color: "text-blue-600",
    dot: "bg-blue-500",
  },
  meeting_started: {
    label: "Meeting Started",
    icon: Video,
    color: "text-teal-600",
    dot: "bg-teal-500",
  },
  prescription_added: {
    label: "Prescription Added",
    icon: ClipboardList,
    color: "text-purple-600",
    dot: "bg-purple-500",
  },
  meeting_ended: {
    label: "Meeting Ended",
    icon: VideoOff,
    color: "text-orange-600",
    dot: "bg-orange-400",
  },
  booking_completed: {
    label: "Booking Completed",
    icon: CheckCircle2,
    color: "text-green-600",
    dot: "bg-green-500",
  },
  booking_cancelled: {
    label: "Booking Cancelled",
    icon: XCircle,
    color: "text-red-600",
    dot: "bg-red-500",
  },
  booking_rescheduled: {
    label: "Booking Rescheduled",
    icon: RefreshCw,
    color: "text-yellow-600",
    dot: "bg-yellow-500",
  },
};

export default function DoctorPatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { getDoctorId } = useAuth();
  const { success: notifySuccess, error: notifyError } = useNotification();
  const patientId = typeof params.id === "string" ? params.id : Array.isArray(params.id) ? params.id[0] : "";

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(true);
  const [sendingDocLink, setSendingDocLink] = useState(false);
  const [writingPrescription, setWritingPrescription] = useState(false);

  const handleWritePrescription = async () => {
    setWritingPrescription(true);
    try {
      const doctorId = getDoctorId();
      if (!doctorId) {
        alert("Doctor ID not found");
        return;
      }
      const docBooking = bookings.find((b) => b.doctor_id === doctorId);
      if (docBooking) {
        router.push(`/doctor/prescriptions?bookingId=${docBooking.id}&customerId=${patientId}`);
      } else {
        const response = await fetch(`/api/booking/getall?customer_id=${patientId}&doctor_id=${doctorId}&page=1&page_size=1`);
        const result = await response.json();
        if (result.success && result.data && result.data.length > 0) {
          router.push(`/doctor/prescriptions?bookingId=${result.data[0].id}&customerId=${patientId}`);
        } else {
          alert("No appointment booking found for this patient under your doctor account.");
        }
      }
    } catch (error) {
      console.error("Error writing prescription:", error);
      alert("Failed to write prescription.");
    } finally {
      setWritingPrescription(false);
    }
  };

  useEffect(() => {
    if (patientId) {
      fetchCustomerDetails();
      fetchBookings();
      fetchPrescriptions();
    }
  }, [patientId]);

  const fetchCustomerDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/customer/getall");
      const result = await response.json();
      if (result.success) {
        const found = result.data.find(
          (c: Customer) => c.id === parseInt(patientId)
        );
        setCustomer(found || null);
      }
    } catch (error) {
      console.error("Error fetching customer:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      setActivityLoading(true);
      const response = await fetch(`/api/booking/getall?customer_id=${patientId}`);
      const result = await response.json();
      if (result.success) {
        setBookings(result.data);
      }
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setActivityLoading(false);
    }
  };

  const fetchPrescriptions = async () => {
    try {
      setPrescriptionsLoading(true);
      const doctorId = getDoctorId();
      const query = doctorId
        ? `/api/prescription/getall?customer_id=${patientId}&doctor_id=${doctorId}`
        : `/api/prescription/getall?customer_id=${patientId}`;
      const response = await fetch(query);
      const result = await response.json();
      if (result.success) {
        setPrescriptions(result.data);
      }
    } catch (error) {
      console.error("Error fetching prescriptions:", error);
    } finally {
      setPrescriptionsLoading(false);
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const formatDateTime = (ts: string) => {
    const d = new Date(ts);
    return (
      d.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }) +
      " · " +
      d.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    );
  };

  const activityEvents = buildActivityTimeline(bookings, prescriptions);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <p className="text-muted-foreground">Patient not found</p>
        <Button onClick={() => router.push("/doctor/patients")} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Patients
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/doctor/patients">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              {customer.name}
            </h2>
            <p className="text-gray-500 mt-1">
              Patient ID: PAT{String(customer.id).padStart(3, "0")}
            </p>
          </div>
        </div>
      </div>

      {/* Patient Information Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
      >
        <h3 className="text-lg font-semibold mb-6 text-gray-900">
          Patient Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500 mb-1">Phone</p>
              <p className="font-medium text-gray-900">{customer.mobile || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500 mb-1">Email</p>
              <p className="font-medium text-gray-900">{customer.email || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500 mb-1">Address</p>
              <p className="font-medium text-gray-900">{customer.address || "N/A"}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm text-gray-500 mb-1">Age</p>
              <p className="font-medium text-gray-900">
                {customer.age ? `${customer.age} years` : "N/A"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <svg className="h-5 w-5 text-gray-400 mt-0.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4" />
              <path d="M12 12v8" />
              <path d="M9 18h6" />
            </svg>
            <div>
              <p className="text-sm text-gray-500 mb-1">Gender</p>
              <p className="font-medium text-gray-900 capitalize">
                {customer.gender || "N/A"}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Patient Issues from Bookings */}
      {(() => {
        const issues = bookings
          .map((b) => {
            const match = b.notes?.match(/Patient Issue:\s*(.+)/);
            return match ? { issue: match[1].trim(), booking: b } : null;
          })
          .filter((x): x is { issue: string; booking: Booking } => x !== null)
          .sort(
            (a, b) =>
              new Date(b.booking.created_at).getTime() -
              new Date(a.booking.created_at).getTime()
          );

        if (activityLoading) return null;
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <ClipboardList className="h-5 w-5 text-teal-500" />
              <h3 className="text-lg font-semibold text-gray-900">Patient Issues</h3>
            </div>
            {issues.length === 0 ? (
              <div className="text-center py-6 text-gray-400 text-sm">
                No patient issues reported
              </div>
            ) : (
              <div className="space-y-3">
                {issues.map(({ issue, booking }, index) => (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index }}
                    className="flex gap-4 p-4 rounded-lg border border-gray-100 bg-gray-50"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{issue}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {booking.booking_reference && (
                          <span className="text-xs text-gray-400 font-mono">
                            #{booking.booking_reference}
                          </span>
                        )}
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-gray-500">{booking.doctor_name}</span>
                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-gray-400">
                          {formatDate(booking.appointment_date)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        );
      })()}

      {/* Activity Timeline + Prescriptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Timeline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
        >
          <h3 className="text-lg font-semibold mb-5 text-gray-900">
            Activity History
          </h3>

          {activityLoading || prescriptionsLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
            </div>
          ) : activityEvents.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <Clock className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No activity yet</p>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-[11px] top-2 bottom-2 w-px bg-gray-200" />
              <div className="space-y-5">
                {activityEvents.map((event, index) => {
                  const cfg = EVENT_CONFIG[event.type];
                  const Icon = cfg.icon;
                  return (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 * index }}
                      className="flex gap-4 relative"
                    >
                      <div
                        className={`w-[22px] h-[22px] rounded-full flex-shrink-0 flex items-center justify-center ${cfg.dot} z-10`}
                      >
                        <Icon className="h-3 w-3 text-white" />
                      </div>
                      <div className="flex-1 min-w-0 pb-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-sm font-medium ${cfg.color}`}>
                            {cfg.label}
                          </span>
                          {event.bookingRef && (
                            <span className="text-xs text-gray-400 font-mono">
                              #{event.bookingRef}
                            </span>
                          )}
                        </div>
                        {(event.doctorName || event.serviceName) && (
                          <p className="text-xs text-gray-500 mt-0.5 truncate">
                            {[event.serviceName, event.doctorName]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatDateTime(event.timestamp)}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>

        {/* Prescriptions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Prescriptions
            </h3>
            <Button
              size="sm"
              className="bg-teal-600 hover:bg-teal-700 text-white font-medium gap-1.5 shadow-sm"
              onClick={handleWritePrescription}
              disabled={writingPrescription}
            >
              {writingPrescription ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Write Prescription
            </Button>
          </div>
          {prescriptionsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
            </div>
          ) : prescriptions.length > 0 ? (
            <div className="space-y-4">
              {prescriptions.map((item, index) => {
                const medicineLines = getMedicineSectionLines(
                  item.prescription_file || ""
                );
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    className="p-4 rounded-lg border border-gray-200"
                  >
                    <div className="mb-3">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-sm text-gray-500">
                          {formatDate(item.created_at)}
                        </p>
                        <Badge className="text-xs px-2 py-0.5 bg-teal-100 text-teal-700 hover:bg-teal-100">
                          Active
                        </Badge>
                      </div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1.5">
                        Medicines
                      </p>
                      {medicineLines.length > 0 ? (
                        <div className="space-y-1.5 mb-2">
                          {medicineLines.map((line, i) => (
                            <p key={i} className="text-sm text-gray-900 leading-relaxed">
                              {line}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-900 mb-2 whitespace-pre-wrap">
                          {item.prescription_file?.trim() || item.notes?.trim() || "—"}
                        </p>
                      )}
                      <p className="text-sm text-gray-500">
                        {item.bookings?.doctors?.doctor_name || "Dr. N/A"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 min-w-[5rem] text-xs h-9 border-gray-300"
                        onClick={() => {
                          if (item.prescription_pdf_url) {
                            window.open(item.prescription_pdf_url, "_blank");
                          } else if (item.prescription_file) {
                            const blob = new Blob([item.prescription_file], {
                              type: "text/plain",
                            });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `prescription_${item.id}.txt`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }
                        }}
                      >
                        <FileText className="h-3.5 w-3.5 mr-1.5" />
                        PDF
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 min-w-[5rem] text-xs h-9 border-gray-300"
                        asChild
                      >
                        <Link href={`/doctor/prescriptions?prescriptionId=${item.id}`}>
                          <Pencil className="h-3.5 w-3.5 mr-1.5" />
                          Edit
                        </Link>
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No prescriptions found for this patient
            </div>
          )}
        </motion.div>
      </div>

      {/* Complaints */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
      >
        <h3 className="text-lg font-semibold mb-4 text-gray-900">Complaints</h3>

        {prescriptionsLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
          </div>
        ) : (
          (() => {
            const complaintsList = prescriptions
              .filter((item) => item.complaints && item.complaints.trim() !== "")
              .sort(
                (a, b) =>
                  new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              );

            return complaintsList.length > 0 ? (
              <div className="space-y-4">
                {complaintsList.map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    className="p-4 rounded-lg border border-gray-200"
                  >
                    <div className="mb-3">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-sm text-gray-500">
                          {formatDate(item.created_at)}
                        </p>
                        <Badge className="text-xs px-2 py-0.5 bg-teal-100 text-teal-700">
                          Active
                        </Badge>
                      </div>
                      <div
                        className="font-medium text-gray-900 mb-1 prose prose-sm max-w-none"
                        dangerouslySetInnerHTML={{ __html: item.complaints || "" }}
                      />
                      <p className="text-sm text-gray-500">
                        {item.bookings?.doctors?.doctor_name || "Dr. N/A"}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No complaints found for this patient
              </div>
            );
          })()
        )}
      </motion.div>

      {/* Patient Documents */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="bg-white rounded-lg border border-gray-200 shadow-sm p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <FolderOpen className="h-5 w-5 text-teal-500" />
          <h3 className="text-lg font-semibold text-gray-900">Patient Documents</h3>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-lg border border-gray-100 bg-gray-50">
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-500 mb-1">Document Upload Link</p>
            <a
              href={`/documents?customerId=${patientId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline break-all"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              {typeof window !== "undefined" ? window.location.origin : ""}/documents?customerId={patientId}
            </a>
            <p className="text-xs text-gray-400 mt-1">
              Share this link with the patient to let them upload medical documents
            </p>
          </div>

          <Button
            size="sm"
            className="bg-teal-500 hover:bg-teal-600 text-white shrink-0 gap-2"
            disabled={sendingDocLink}
            onClick={async () => {
              setSendingDocLink(true);
              try {
                const origin = typeof window !== "undefined" ? window.location.origin : "";
                const res = await fetch("/api/documents/send-link", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    customer_id: patientId,
                    documents_url: `${origin}/documents?customerId=${patientId}`,
                  }),
                });
                const data = await res.json();
                if (res.ok && data.success) {
                  notifySuccess("Document link sent via WhatsApp");
                } else {
                  notifyError(data.error || "Failed to send WhatsApp message");
                }
              } catch {
                notifyError("Failed to send WhatsApp message");
              } finally {
                setSendingDocLink(false);
              }
            }}
          >
            {sendingDocLink ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {sendingDocLink ? "Sending…" : "Send via WhatsApp"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

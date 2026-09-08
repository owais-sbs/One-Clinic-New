"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useNotification } from "@/lib/notification-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CheckCircle2,
  Plus,
  Trash2,
  Pill,
  SendHorizonal,
  FlaskConical,
  Eye,
  Loader2,
  ImagePlus,
  X,
} from "lucide-react";

// Helper function to strip HTML tags
function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

type MedicineItem = {
  id: string;
  name: string;
  composition?: string;
  dosage?: string;
  timingRelation?: string;
  frequency: string;
  customFrequency?: string;
  duration: string;
  customDuration?: string;
  notes?: string;
};

type Booking = {
  id: number;
  booking_reference: string;
  customer_id: number;
  customer_name: string;
  doctor_id: number;
  appointment_date: string;
  appointment_time: string;
};

type Customer = {
  id: number;
  name: string;
  email: string;
};

const FREQUENCY_OPTIONS = [
  "Once daily",
  "Twice daily",
  "Three times daily",
  "Four times daily",
  "Every 4 hours",
  "Every 6 hours",
  "Every 8 hours",
  "Every 12 hours",
  "As needed (PRN)",
  "Before meals",
  "After meals",
  "At bedtime",
  "Custom",
];

const DURATION_OPTIONS = [
  "3 days",
  "5 days",
  "7 days",
  "10 days",
  "14 days",
  "21 days",
  "1 month",
  "2 months",
  "3 months",
  "Ongoing",
  "Until further notice",
  "Custom",
];

function getTimingBreakdown(dosage: string, timingRelation: string): string {
  const d = (dosage || '').trim();
  const tr = (timingRelation || '').trim();
  const parts = d.split('-').map(p => p.trim());
  if (parts.length === 3) {
    const [m, a, n] = parts;
    const timingParts = [];
    if (tr === 'After Food' || tr === 'After meals') {
      if (m && m !== '0') timingParts.push(`${m} After breakfast`);
      if (a && a !== '0') timingParts.push(`${a} After lunch`);
      if (n && n !== '0') timingParts.push(`${n} After dinner`);
    } else if (tr === 'Before Food' || tr === 'Before meals') {
      if (m && m !== '0') timingParts.push(`${m} Before breakfast`);
      if (a && a !== '0') timingParts.push(`${a} Before lunch`);
      if (n && n !== '0') timingParts.push(`${n} Before dinner`);
    } else if (tr === 'Empty Stomach') {
      if (m && m !== '0') timingParts.push(`${m} Empty Stomach`);
      if (a && a !== '0') timingParts.push(`${a} Empty Stomach`);
      if (n && n !== '0') timingParts.push(`${n} Empty Stomach`);
    } else if (tr === 'With Food') {
      if (m && m !== '0') timingParts.push(`${m} With breakfast`);
      if (a && a !== '0') timingParts.push(`${a} With lunch`);
      if (n && n !== '0') timingParts.push(`${n} With dinner`);
    } else {
      if (m && m !== '0') timingParts.push(`${m} - Morning`);
      if (a && a !== '0') timingParts.push(`${a} - Afternoon`);
      if (n && n !== '0') timingParts.push(`${n} - Night`);
    }
    return timingParts.join(', ');
  }
  return '';
}

function makeId() {
  return Math.random().toString(36).slice(2, 9);
}

const emptyItem = (): MedicineItem => ({
  id: makeId(),
  name: "",
  composition: "",
  dosage: "",
  timingRelation: "After Food",
  frequency: "",
  customFrequency: "",
  duration: "",
  customDuration: "",
  notes: "",
});

export function PrescriptionForm({ onSuccess }: { onSuccess?: () => void }) {
  const { warning, error: notifyError, success: notifySuccess } = useNotification();
  const searchParams = useSearchParams();
  const bookingIdParam = searchParams.get("bookingId");
  const patientNameParam = searchParams.get("patientName");
  const appointmentRefParam = searchParams.get("appointmentRef");

  const [bookingData, setBookingData] = useState<Booking | null>(null);
  const [isLoadingBooking, setIsLoadingBooking] = useState(false);
  const [isDisabled, setIsDisabled] = useState(false);

  const [items, setItems] = useState<MedicineItem[]>([emptyItem()]);
  const [complaints, setComplaints] = useState("");
  const [history, setHistory] = useState("");
  const [notes, setNotes] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [uploadingIndexes, setUploadingIndexes] = useState<Set<number>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);

  // Fetch booking data if bookingId is provided in URL
  useEffect(() => {
    if (bookingIdParam) {
      fetchBookingData(parseInt(bookingIdParam));
      setIsDisabled(true); // Disable fields when coming from appointment card
    }
  }, [bookingIdParam]);

  const fetchBookingData = async (bookingId: number) => {
    setIsLoadingBooking(true);
    try {
      const response = await fetch(`/api/booking/getall?order_by=appointment`);
      const result = await response.json();
      
      if (result.success) {
        const booking = result.data.find((b: any) => b.id === bookingId);
        if (booking) {
          setBookingData({
            id: booking.id,
            booking_reference: booking.booking_reference,
            customer_id: booking.customer_id,
            customer_name: booking.customer_name,
            doctor_id: booking.doctor_id,
            appointment_date: booking.appointment_date,
            appointment_time: booking.appointment_time,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching booking:', error);
    } finally {
      setIsLoadingBooking(false);
    }
  };

  const updateItem = (id: string, field: keyof MedicineItem, value: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const addItem = () => {
    setItems((prev) => [...prev, emptyItem()]);
  };

  const removeItem = (id: string) => {
    if (items.length === 1) return; // keep at least one row
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const canSubmit =
    bookingData &&
    items.length > 0;

  const handleAddImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    // reset input so same file can be re-selected
    e.target.value = "";

    const startIndex = imagePreviews.length;
    const newPreviews = files.map((f) => URL.createObjectURL(f));
    setImagePreviews((prev) => [...prev, ...newPreviews]);
    setImageUrls((prev) => [...prev, ...files.map(() => "")]);
    setUploadingIndexes((prev) => {
      const next = new Set(prev);
      files.forEach((_, i) => next.add(startIndex + i));
      return next;
    });

    await Promise.all(
      files.map(async (file, i) => {
        const idx = startIndex + i;
        try {
          const fd = new FormData();
          fd.append("file", file);
          const res = await fetch("/api/prescription/upload-image", { method: "POST", body: fd });
          const result = await res.json();
          if (res.ok && result.url) {
            setImageUrls((prev) => {
              const next = [...prev];
              next[idx] = result.url;
              return next;
            });
          } else {
            notifyError(result.error || "Image upload failed");
            removeImage(idx);
          }
        } catch {
          notifyError("Image upload failed");
          removeImage(idx);
        } finally {
          setUploadingIndexes((prev) => {
            const next = new Set(prev);
            next.delete(idx);
            return next;
          });
        }
      })
    );
  };

  const removeImage = (idx: number) => {
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
    setImageUrls((prev) => prev.filter((_, i) => i !== idx));
    setUploadingIndexes((prev) => {
      const next = new Set<number>();
      prev.forEach((v) => { if (v !== idx) next.add(v > idx ? v - 1 : v); });
      return next;
    });
  };

  const handlePreview = async () => {
    if (!bookingData) return;
    setIsPreviewing(true);
    try {
      const prescriptionContent = items.map((item, idx) => {
        const freq = item.frequency === "Custom" ? stripHtml(item.customFrequency || "") : item.frequency;
        const dur = item.duration === "Custom" ? stripHtml(item.customDuration || "") : item.duration;
        return `${idx + 1}. ${stripHtml(item.name)} | ${stripHtml(item.dosage || '')} | ${stripHtml(item.timingRelation || '')} | ${stripHtml(freq)} | ${stripHtml(dur)} | ${stripHtml(item.composition || '')} | ${stripHtml(item.notes || '')}`;
      }).join('\n');

      const response = await fetch('/api/prescription/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: bookingData.id,
          doctor_id: bookingData.doctor_id ?? 7,
          customer_id: bookingData.customer_id,
          prescription_file: prescriptionContent,
          complaints: complaints || null,
          history: history || null,
          notes: notes || null,
          image_url: imageUrls.filter(Boolean).join(",") || null,
          medicine_items: items, // Pass raw medicine items with HTML
        }),
      });

      if (!response.ok) throw new Error('Preview failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (e) {
      alert('Failed to generate preview. Please try again.');
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!bookingData) {
      warning('Booking data not loaded');
      return;
    }

    setIsSubmitting(true);

    try {
      const prescriptionContent = items.map((item, idx) => {
        const freq = item.frequency === "Custom" ? stripHtml(item.customFrequency || "") : item.frequency;
        const dur = item.duration === "Custom" ? stripHtml(item.customDuration || "") : item.duration;
        return `${idx + 1}. ${stripHtml(item.name)} | ${stripHtml(item.dosage || '')} | ${stripHtml(item.timingRelation || '')} | ${stripHtml(freq)} | ${stripHtml(dur)} | ${stripHtml(item.composition || '')} | ${stripHtml(item.notes || '')}`;
      }).join('\n');

      const fullPrescription = prescriptionContent;

      // Prefer doctor_id from booking; fallback to hardcoded for now
      const doctorId = bookingData.doctor_id ?? 7;

      console.log('Submitting prescription:', {
        booking_id: bookingData.id,
        doctor_id: doctorId,
        customer_id: bookingData.customer_id,
      });

      const response = await fetch('/api/prescription/addorupdate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          booking_id: bookingData.id,
          doctor_id: doctorId,
          customer_id: bookingData.customer_id,
          prescription_file: fullPrescription,
          complaints: complaints || null,
          history: history || null,
          notes: notes || null,
          image_url: imageUrls.filter(Boolean).join(",") || null,
          medicine_items: items, // Pass raw medicine items with HTML
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create prescription');
      }

      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setItems([emptyItem()]);
        setComplaints("");
        setHistory("");
        setNotes("");
        setImageUrls([]);
        setImagePreviews([]);
        onSuccess?.(); // Trigger refresh in parent component
      }, 3000);
    } catch (err: any) {
      console.error('Error submitting prescription:', err);
      notifyError(err.message || 'Failed to submit prescription. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <Card className="shadow-sm border-border">
        <CardContent className="flex flex-col items-center justify-center p-12 text-center min-h-[400px]">
          <div className="h-16 w-16 bg-success/10 text-success rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-semibold text-text-primary mb-2">
            Prescription Sent
          </h3>
          <p className="text-muted-foreground mb-6 max-w-sm text-sm">
            The prescription has been generated and attached to the patient's
            record. They will be notified automatically.
          </p>
          <Button variant="outline" onClick={() => setIsSuccess(false)}>
            Write Another
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm border-border">
      <CardHeader className="border-b border-border/50 pb-4 bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-lg">
            <FlaskConical className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">New Prescription</CardTitle>
            <CardDescription className="mt-0.5">
              Add medicines one by one — the prescription will be
              auto-generated.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6 pt-6">
          {/* Patient + Appointment - DISABLED when coming from appointment card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Patient</Label>
              {isLoadingBooking ? (
                <div className="h-10 border rounded-md flex items-center px-3 text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : bookingData ? (
                <div className="h-10 border rounded-md flex items-center px-3 text-sm bg-muted cursor-not-allowed">
                  {bookingData.customer_name} (ID: {bookingData.customer_id}) ✓
                </div>
              ) : (
                <div className="h-10 border rounded-md flex items-center px-3 text-sm text-muted-foreground">
                  No booking selected
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Related Appointment</Label>
              {isLoadingBooking ? (
                <div className="h-10 border rounded-md flex items-center px-3 text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : bookingData ? (
                <div className="h-10 border rounded-md flex items-center px-3 text-sm bg-muted cursor-not-allowed">
                  {bookingData.booking_reference} — {bookingData.appointment_date} ✓
                </div>
              ) : (
                <div className="h-10 border rounded-md flex items-center px-3 text-sm text-muted-foreground">
                  No appointment selected
                </div>
              )}
            </div>
          </div>

          {/* Medicine line items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <Pill className="h-4 w-4 text-primary" />
                Medicines
              </Label>
              <span className="text-xs text-muted-foreground">
                {items.length} item{items.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Items */}
            <div className="space-y-4">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 bg-muted/30 rounded-lg border border-border/60 items-stretch text-left"
                >
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">
                      Medicine #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-danger hover:bg-danger/10 hover:text-danger shrink-0"
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                      title="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Row 1: Name, Composition, Dosage */}
                  <div className="grid grid-cols-1 md:grid-cols-[40%_40%_20%] gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary">Medicine Name</label>
                      <RichTextEditor
                        placeholder="e.g., AMOXYCLAV 625MG TABLET *"
                        value={item.name}
                        onChange={(html) => updateItem(item.id, "name", html)}
                        className="border-border bg-white min-h-[36px]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary">Composition</label>
                      <Input
                        placeholder="e.g., Amoxycillin 500 MG + Clavulanic acid 125 MG"
                        value={item.composition || ""}
                        onChange={(e) => updateItem(item.id, "composition", e.target.value)}
                        className="border-border bg-white h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary">Dosage</label>
                      <Input
                        placeholder="e.g., 1 - 0 - 1"
                        value={item.dosage || ""}
                        onChange={(e) => updateItem(item.id, "dosage", e.target.value)}
                        className="border-border bg-white h-9 text-sm"
                      />
                    </div>
                  </div>

                  {/* Row 2: Food relation, Frequency, Duration, Notes */}
                  <div className="grid grid-cols-1 md:grid-cols-[20%_20%_20%_40%] gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary">Timing Relation</label>
                      <Select
                        value={item.timingRelation || "After Food"}
                        onValueChange={(val) => updateItem(item.id, "timingRelation", val)}
                      >
                        <SelectTrigger className="border-border bg-white h-9 text-sm">
                          <SelectValue placeholder="Timing Relation" />
                        </SelectTrigger>
                        <SelectContent className="z-50">
                          <SelectItem value="After Food">After Food</SelectItem>
                          <SelectItem value="Before Food">Before Food</SelectItem>
                          <SelectItem value="Empty Stomach">Empty Stomach</SelectItem>
                          <SelectItem value="With Food">With Food</SelectItem>
                          <SelectItem value="None">None</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary">Frequency</label>
                      <Select
                        value={item.frequency}
                        onValueChange={(val) => updateItem(item.id, "frequency", val)}
                      >
                        <SelectTrigger className="border-border bg-white h-9 text-sm">
                          <SelectValue placeholder="Frequency" />
                        </SelectTrigger>
                        <SelectContent className="z-50">
                          {FREQUENCY_OPTIONS.map((f) => (
                            <SelectItem key={f} value={f}>
                              {f}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {item.frequency === "Custom" && (
                        <div className="mt-1">
                          <RichTextEditor
                            placeholder="e.g., Every 3 days"
                            value={item.customFrequency || ""}
                            onChange={(html) => updateItem(item.id, "customFrequency", html)}
                            className="border-border bg-white min-h-[36px]"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary">Duration</label>
                      <Select
                        value={item.duration}
                        onValueChange={(val) => updateItem(item.id, "duration", val)}
                      >
                        <SelectTrigger className="border-border bg-white h-9 text-sm">
                          <SelectValue placeholder="Duration" />
                        </SelectTrigger>
                        <SelectContent className="z-50">
                          {DURATION_OPTIONS.map((d) => (
                            <SelectItem key={d} value={d}>
                              {d}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {item.duration === "Custom" && (
                        <div className="mt-1">
                          <RichTextEditor
                            placeholder="e.g., 2 weeks"
                            value={item.customDuration || ""}
                            onChange={(html) => updateItem(item.id, "customDuration", html)}
                            className="border-border bg-white min-h-[36px]"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-text-secondary">Notes</label>
                      <Input
                        placeholder="e.g., ANTISEPTIC, for pain, etc."
                        value={item.notes || ""}
                        onChange={(e) => updateItem(item.id, "notes", e.target.value)}
                        className="border-border bg-white h-9 text-sm"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2 border-dashed border-border text-text-secondary hover:text-primary hover:border-primary/40 hover:bg-primary/5 w-full"
              onClick={addItem}
            >
              <Plus className="h-4 w-4" />
              Add Another Medicine
            </Button>
          </div>

          {/* Preview strip */}
          {canSubmit && (
            <div className="rounded-lg bg-primary-light border border-primary/20 p-4 space-y-3">
              <p className="text-xs font-semibold text-primary/80 uppercase tracking-wide">
                Prescription Preview
              </p>
              <div className="overflow-x-auto text-left bg-white p-4 rounded border border-gray-200">
                <table className="w-full text-left text-sm border-collapse font-sans text-gray-900">
                  <thead>
                    <tr className="border-t border-b border-gray-400">
                      <th className="py-2.5 font-bold text-gray-800 text-left w-7/12">Medicine</th>
                      <th className="py-2.5 font-bold text-gray-800 text-center w-2/12">Dosage</th>
                      <th className="py-2.5 font-bold text-gray-800 text-left w-3/12">Timing - Freq. - Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const cleanName = stripHtml(item.name || '');
                      const cleanComp = item.composition ? stripHtml(item.composition) : '';
                      const cleanDosage = item.dosage ? stripHtml(item.dosage) : '';
                      const cleanNotes = item.notes ? stripHtml(item.notes) : '';
                      
                      const tr = item.timingRelation || '';
                      const freq = item.frequency === "Custom" ? stripHtml(item.customFrequency || "") : item.frequency;
                      const dur = item.duration === "Custom" ? stripHtml(item.customDuration || "") : item.duration;
                      
                      let tfdText = '';
                      const tfdParts = [];
                      if (freq || dur) {
                        if (tr && tr !== 'None' && tr !== 'N/A') {
                          tfdParts.push(tr);
                        } else {
                          tfdParts.push('');
                        }
                        if (freq) tfdParts.push(freq);
                        if (dur) tfdParts.push(dur);
                        tfdText = tfdParts.join(' - ').replace(/^ - /, '- ');
                      } else if (tr && tr !== 'None' && tr !== 'N/A') {
                        tfdText = tr;
                      }

                      const timingBreakdown = getTimingBreakdown(item.dosage || '', item.timingRelation || '');

                      return (
                        <tr key={item.id} className="border-b border-gray-300 align-top">
                          <td className="py-2.5 pr-4 text-left">
                            <div className="font-bold text-gray-900">
                              {idx + 1})&nbsp;&nbsp;{cleanName.toUpperCase()}
                            </div>
                            {cleanComp && (
                              <div className="text-xs text-gray-600 mt-0.5 ml-6">
                                Composition : {cleanComp}
                              </div>
                            )}
                            {timingBreakdown && (
                              <div className="text-xs text-gray-600 mt-0.5 ml-6">
                                Timing : {timingBreakdown}
                              </div>
                            )}
                            {cleanNotes && (
                              <div className="text-xs text-gray-600 mt-0.5 ml-6">
                                Notes : {cleanNotes}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-center text-gray-900 font-medium">
                            {cleanDosage}
                          </td>
                          <td className="py-2.5 text-left text-gray-900">
                            {tfdText}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Complaints & History */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Chief Complaints <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <RichTextEditor
                value={complaints}
                onChange={setComplaints}
                placeholder="E.g., Fever for 3 days, headache..."
                className="min-h-[90px]"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Medical History <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <RichTextEditor
                value={history}
                onChange={setHistory}
                placeholder="E.g., Known case of Asthma, previous surgery..."
                className="min-h-[90px]"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Additional Instructions{" "}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <RichTextEditor
              value={notes}
              onChange={setNotes}
              placeholder="E.g., Take with food. Avoid alcohol. Return for review in 2 weeks..."
              className="min-h-[90px]"
            />
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium flex items-center gap-2">
                <ImagePlus className="h-4 w-4 text-primary" />
                Attach Images
                <span className="text-muted-foreground font-normal">(optional — appear in PDF)</span>
              </Label>
              <label className="cursor-pointer">
                <Button type="button" variant="outline" size="sm" className="gap-1.5 pointer-events-none" asChild>
                  <span>
                    <Plus className="h-3.5 w-3.5" />
                    Add Image
                  </span>
                </Button>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleAddImages}
                />
              </label>
            </div>

            {imagePreviews.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {imagePreviews.map((preview, idx) => (
                  <div key={idx} className="relative group aspect-square">
                    <img
                      src={preview}
                      alt={`Attachment ${idx + 1}`}
                      className="w-full h-full object-cover rounded-lg border border-border"
                    />
                    {uploadingIndexes.has(idx) && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/70 rounded-lg">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute -top-1.5 -right-1.5 bg-white border border-border rounded-full p-0.5 shadow opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3 w-3 text-danger" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors">
                <ImagePlus className="h-5 w-5 text-muted-foreground mb-1" />
                <span className="text-sm text-muted-foreground">Click to upload images</span>
                <span className="text-xs text-muted-foreground mt-0.5">JPEG, PNG, WebP — multiple allowed</span>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleAddImages}
                />
              </label>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex justify-between border-t border-border/50 pt-5 mt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setItems([emptyItem()]);
              setComplaints("");
              setHistory("");
              setNotes("");
              setImageUrls([]);
              setImagePreviews([]);
            }}
          >
            Clear
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!canSubmit || isPreviewing}
              onClick={handlePreview}
              className="gap-2"
            >
              {isPreviewing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
              Preview PDF
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              className="gap-2 shadow-sm min-w-[160px]"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2 animate-pulse">
                  Generating…
                </span>
              ) : (
                <>
                  <SendHorizonal className="h-4 w-4" />
                  Send Prescription
                </>
              )}
            </Button>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}

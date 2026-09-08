"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useNotification } from "@/lib/notification-context";
import {
  Upload, Eye, FileText, Loader2, FolderOpen, FilePlus2,
  ShieldCheck, Trash2, CheckCircle2, CreditCard, Calendar,
  Stethoscope, BadgeCheck, Clock,
} from "lucide-react";

const MAX_DOCS = 15;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type PatientDocument = {
  id: number;
  customer_id: number;
  uploaded_by: "Doctor" | "Patient";
  file_name: string;
  file_url: string;
  file_type: string;
  uploaded_at: string;
  is_deleted: boolean;
};

type UploadingFile = {
  id: string;
  name: string;
  preview?: string;
};

type PaymentRecord = {
  id: number;
  booking_id: number;
  amount: number;
  currency: string;
  payment_status: string;
  payment_gateway: string | null;
  transaction_reference: string | null;
  payment_date: string;
  booking_reference?: string | null;
  service_name?: string | null;
  doctor_name?: string | null;
  appointment_date?: string | null;
  appointment_time?: string | null;
};

function DocumentsContent() {
  const searchParams = useSearchParams();
  const customerId = searchParams.get("customerId");
  const viewerRoleParam = searchParams.get("role") as "Doctor" | "Patient" | null;
  const viewerRole: "Doctor" | "Patient" = viewerRoleParam === "Doctor" ? "Doctor" : "Patient";

  const { error: notifyError, success: notifySuccess } = useNotification();

  const [documents, setDocuments] = useState<PatientDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<UploadingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedBy, setUploadedBy] = useState<"Doctor" | "Patient">(viewerRole);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [newlyUploadedIds, setNewlyUploadedIds] = useState<Set<number>>(new Set());
  const [showDone, setShowDone] = useState(false);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = useCallback(async () => {
    if (!customerId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/documents?customerId=${customerId}`);
      const result = await res.json();
      if (result.success) setDocuments(result.data);
      else notifyError("Failed to load documents");
    } catch { notifyError("Failed to load documents"); }
    finally { setLoading(false); }
  }, [customerId, notifyError]);

  // Fetch bookings for this customer, then their payments
  const fetchPayments = useCallback(async () => {
    if (!customerId) return;
    setPaymentsLoading(true);
    try {
      const bRes = await fetch(`/api/booking/getall?customer_id=${customerId}`);
      const bResult = await bRes.json();
      if (!bResult.success || !Array.isArray(bResult.data)) { setPayments([]); return; }

      const bookings = bResult.data as {
        id: number; booking_reference: string | null;
        service_name: string; doctor_name: string;
        appointment_date: string; appointment_time: string;
        payment_status: string | null; amount: number | null; currency: string | null;
      }[];

      // Build payment records from bookings that have amount data
      const records: PaymentRecord[] = bookings
        .filter((b) => b.amount != null && b.payment_status && b.payment_status !== 'Pending')
        .map((b) => ({
          id: b.id,
          booking_id: b.id,
          amount: b.amount!,
          currency: b.currency || 'INR',
          payment_status: b.payment_status!,
          payment_gateway: null,
          transaction_reference: null,
          payment_date: b.appointment_date,
          booking_reference: b.booking_reference,
          service_name: b.service_name,
          doctor_name: b.doctor_name,
          appointment_date: b.appointment_date,
          appointment_time: b.appointment_time,
        }));

      setPayments(records);
    } catch { setPayments([]); }
    finally { setPaymentsLoading(false); }
  }, [customerId]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);
  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const uploadFiles = async (files: File[]) => {
    if (!customerId) return;
    const remaining = MAX_DOCS - documents.length;
    if (remaining <= 0) { notifyError(`Maximum ${MAX_DOCS} documents allowed per patient.`); return; }
    const toUpload = files.slice(0, remaining);
    if (files.length > remaining) notifyError(`Only ${remaining} more file(s) can be uploaded.`);

    const validFiles: File[] = [];
    for (const file of toUpload) {
      if (!ALLOWED_TYPES.includes(file.type)) { notifyError(`${file.name}: Only JPG, PNG, and PDF files are allowed.`); continue; }
      if (file.size > MAX_FILE_SIZE) { notifyError(`${file.name}: File size must not exceed 5 MB.`); continue; }
      validFiles.push(file);
    }
    if (!validFiles.length) return;

    const newUploading: UploadingFile[] = validFiles.map((f) => ({
      id: Math.random().toString(36).slice(2),
      name: f.name,
      preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined,
    }));
    setUploading((prev) => [...prev, ...newUploading]);

    await Promise.all(validFiles.map(async (file, i) => {
      const uid = newUploading[i].id;
      try {
        const fd = new FormData();
        fd.append("customer_id", customerId);
        fd.append("uploaded_by", uploadedBy);
        fd.append("file", file);
        const res = await fetch("/api/documents/upload", { method: "POST", body: fd });
        const result = await res.json();
        if (res.ok && result.success) {
          setDocuments((prev) => [result.data, ...prev]);
          setNewlyUploadedIds((prev) => new Set([...prev, result.data.id]));
          setShowDone(true);
          notifySuccess(`${file.name} uploaded successfully`);
        } else { notifyError(result.error || `Failed to upload ${file.name}`); }
      } catch { notifyError(`Failed to upload ${file.name}`); }
      finally { setUploading((prev) => prev.filter((u) => u.id !== uid)); }
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length) uploadFiles(files);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) uploadFiles(files);
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      const result = await res.json();
      if (result.success) {
        setDocuments((prev) => prev.filter((d) => d.id !== id));
        setNewlyUploadedIds((prev) => { const n = new Set(prev); n.delete(id); return n; });
        notifySuccess("Document removed");
      } else { notifyError("Failed to delete document"); }
    } catch { notifyError("Failed to delete document"); }
    finally { setDeletingId(null); setDeleteConfirm(null); }
  };

  const canDelete = (doc: PatientDocument) => doc.uploaded_by === viewerRole;

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

  const formatTime = (t: string) => {
    const [h, m] = t.split(":");
    const hr = parseInt(h); const ampm = hr >= 12 ? "PM" : "AM";
    return `${hr % 12 || 12}:${m} ${ampm}`;
  };

  const formatAmount = (amount: number, currency: string) => {
    if (currency === 'USD') return `USD ${amount.toFixed(2)}`;
    return `₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  };

  const statusColor = (s: string) => {
    switch (s.toLowerCase()) {
      case 'paid': return 'bg-green-100 text-green-700';
      case 'free': return 'bg-blue-100 text-blue-600';
      case 'pending': return 'bg-yellow-100 text-yellow-700';
      case 'failed': return 'bg-red-100 text-red-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  const isImage = (type: string) => ["jpg", "jpeg", "png"].includes(type.toLowerCase());
  const totalCount = documents.length + uploading.length;
  const pct = Math.round((documents.length / MAX_DOCS) * 100);
  const totalPaid = payments.filter(p => ['paid','free','cash','upi','neft'].includes(p.payment_status.toLowerCase()))
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  if (!customerId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50/30 to-pink-50/20 flex items-center justify-center p-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-12 text-center max-w-sm">
          <FolderOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No patient ID provided in the URL.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50/30 to-pink-50/20 p-4 md:p-8">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-gradient-to-br from-pink-200/30 to-pink-300/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-gradient-to-tl from-purple-200/25 to-blue-200/20 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto space-y-6">

        {/* Header */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="bg-blue-100 p-2 rounded-xl">
                  <FilePlus2 className="h-5 w-5 text-blue-600" />
                </div>
                <h1 className="text-2xl font-bold text-gray-800">Medical Documents</h1>
              </div>
              <p className="text-gray-500 text-sm mt-1">Securely upload your medical files and reports</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold text-gray-800">{documents.length}<span className="text-gray-400 text-base font-normal">/{MAX_DOCS}</span></p>
              <p className="text-xs text-gray-400">documents</p>
            </div>
          </div>
          <div className="mt-4">
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, background: pct >= 90 ? "#ef4444" : pct >= 70 ? "#f59e0b" : "#3b82f6" }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">{MAX_DOCS - documents.length} slots remaining</p>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-6 md:p-8">
          <div className="flex items-center gap-2 mb-5">
            <div className="bg-green-100 p-2 rounded-xl">
              <CreditCard className="h-5 w-5 text-green-600" />
            </div>
            <h2 className="font-semibold text-gray-800 text-lg">Payment History</h2>
            {!paymentsLoading && payments.length > 0 && (
              <span className="ml-auto text-sm font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full">
                Total Paid: {formatAmount(totalPaid, payments[0]?.currency || 'INR')}
              </span>
            )}
          </div>

          {paymentsLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
            </div>
          ) : payments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
              <div className="bg-gray-100 p-3 rounded-2xl">
                <CreditCard className="h-7 w-7 text-gray-400" />
              </div>
              <p className="text-gray-500 text-sm">No payment records found.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div key={p.id} className="border border-gray-100 rounded-2xl p-4 bg-white hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {p.booking_reference && (
                          <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                            {p.booking_reference}
                          </span>
                        )}
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor(p.payment_status)}`}>
                          {p.payment_status === 'Free' ? (
                            <span className="flex items-center gap-1"><BadgeCheck className="h-3 w-3" />Free</span>
                          ) : p.payment_status}
                        </span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {p.service_name && p.service_name !== 'N/A' && (
                          <div className="flex items-center gap-1.5 text-sm text-gray-700">
                            <Stethoscope className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                            <span className="truncate">{p.service_name}</span>
                          </div>
                        )}
                        {p.doctor_name && p.doctor_name !== 'N/A' && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <span className="text-gray-400">Dr.</span>
                            <span>{p.doctor_name}</span>
                          </div>
                        )}
                        {p.appointment_date && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-400">
                            <Calendar className="h-3 w-3 shrink-0" />
                            <span>{formatDate(p.appointment_date)}</span>
                            {p.appointment_time && (
                              <>
                                <Clock className="h-3 w-3 shrink-0 ml-1" />
                                <span>{formatTime(p.appointment_time)}</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-bold text-gray-900">
                        {p.payment_status === 'Free' ? (
                          <span className="text-blue-600 text-base">Free</span>
                        ) : formatAmount(p.amount, p.currency)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upload Section */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-6 md:p-8 space-y-5">
          <h2 className="font-semibold text-gray-700 flex items-center gap-2">
            <Upload className="h-4 w-4 text-blue-500" />
            Upload New Document
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">Uploading as:</span>
            <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
              {(["Patient", "Doctor"] as const).map((role) => (
                <button key={role} type="button" onClick={() => setUploadedBy(role)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${uploadedBy === role ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"}`}>
                  {role}
                </button>
              ))}
            </div>
          </div>
          <div onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)} onDrop={handleDrop}
            onClick={() => totalCount < MAX_DOCS && fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-2xl transition-all cursor-pointer select-none ${
              isDragging ? "border-blue-400 bg-blue-50 scale-[1.01]"
              : totalCount >= MAX_DOCS ? "border-gray-200 bg-gray-50 cursor-not-allowed opacity-60"
              : "border-gray-200 hover:border-blue-300 hover:bg-blue-50/50"}`}>
            <div className="bg-blue-100 p-3 rounded-2xl mb-3">
              <Upload className="h-6 w-6 text-blue-500" />
            </div>
            <p className="text-sm font-medium text-gray-700">
              {totalCount >= MAX_DOCS ? `Limit of ${MAX_DOCS} reached` : "Click or drag & drop files"}
            </p>
            <p className="text-xs text-gray-400 mt-1">JPG, PNG, PDF — max 5 MB each</p>
            <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png,.pdf" multiple className="hidden" onChange={handleFileChange} />
          </div>

          {uploading.length > 0 && (
            <div className="space-y-2">
              {uploading.map((u) => (
                <div key={u.id} className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                  {u.preview ? <img src={u.preview} alt="" className="h-9 w-9 object-cover rounded-lg" />
                    : <div className="h-9 w-9 bg-blue-100 rounded-lg flex items-center justify-center"><FileText className="h-4 w-4 text-blue-500" /></div>}
                  <span className="text-sm text-gray-700 flex-1 truncate">{u.name}</span>
                  <Loader2 className="h-4 w-4 animate-spin text-blue-500 shrink-0" />
                </div>
              ))}
            </div>
          )}

          {showDone && uploading.length === 0 && (
            <button type="button"
              onClick={() => { setShowDone(false); setNewlyUploadedIds(new Set()); notifySuccess("Documents saved successfully!"); }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-semibold text-sm shadow-lg transition-all">
              <CheckCircle2 className="h-4 w-4" />
              Done — Confirm Uploads
            </button>
          )}

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <ShieldCheck className="h-3.5 w-3.5 text-green-500 shrink-0" />
            Files are stored securely and only accessible to your care team
          </div>
        </div>

        {/* Document List */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl p-6 md:p-8">
          <h2 className="font-semibold text-gray-700 mb-5">Uploaded Documents</h2>
          {loading ? (
            <div className="flex items-center justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-blue-400" /></div>
          ) : documents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
              <div className="bg-gray-100 p-4 rounded-2xl"><FolderOpen className="h-8 w-8 text-gray-400" /></div>
              <p className="text-gray-500 text-sm">No documents uploaded yet.</p>
              <p className="text-gray-400 text-xs">Use the upload section above to add your first file.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {documents.map((doc) => {
                const isNew = newlyUploadedIds.has(doc.id);
                const deletable = canDelete(doc);
                return (
                  <div key={doc.id} className={`border rounded-2xl overflow-hidden bg-white hover:shadow-md transition-shadow ${isNew ? "border-blue-300 ring-2 ring-blue-100" : "border-gray-100"}`}>
                    <div className="h-40 bg-gray-50 flex items-center justify-center overflow-hidden relative">
                      {isImage(doc.file_type) ? (
                        <img src={doc.file_url} alt={doc.file_name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <div className="bg-red-50 p-3 rounded-2xl"><FileText className="h-8 w-8 text-red-400" /></div>
                          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{doc.file_type} file</span>
                        </div>
                      )}
                      {isNew && <span className="absolute top-2 right-2 bg-blue-500 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">New</span>}
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-medium text-gray-800 truncate" title={doc.file_name}>{doc.file_name}</p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${doc.uploaded_by === "Doctor" ? "bg-blue-50 text-blue-600" : "bg-green-50 text-green-600"}`}>
                          {doc.uploaded_by}
                        </span>
                        <span className="text-xs text-gray-400">{formatDate(doc.uploaded_at)}</span>
                      </div>
                    </div>
                    <div className="flex border-t border-gray-100">
                      <a href={doc.file_url} target="_blank" rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                        <Eye className="h-3.5 w-3.5" />View
                      </a>
                      {deletable && (
                        <>
                          <div className="w-px bg-gray-100" />
                          {deleteConfirm === doc.id ? (
                            <div className="flex flex-1">
                              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2.5 text-xs font-medium text-gray-500 hover:bg-gray-50 transition-colors">Cancel</button>
                              <div className="w-px bg-gray-100" />
                              <button onClick={() => handleDelete(doc.id)} disabled={deletingId === doc.id}
                                className="flex-1 flex items-center justify-center gap-1 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50">
                                {deletingId === doc.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                Confirm
                              </button>
                            </div>
                          ) : (
                            <button onClick={() => setDeleteConfirm(doc.id)}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors">
                              <Trash2 className="h-3.5 w-3.5" />Delete
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 pb-4">
          OneClinic Hospital Management · Secure Document Portal
        </p>
      </div>
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50/30 to-pink-50/20 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
      </div>
    }>
      <DocumentsContent />
    </Suspense>
  );
}

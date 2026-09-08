"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  FolderOpen,
  FileText,
  Eye,
  Trash2,
  Loader2,
  Search,
  Filter,
  Users,
  Stethoscope,
  Download,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNotification } from "@/lib/notification-context";
import Link from "next/link";

interface AdminDocument {
  id: number;
  customer_id: number;
  patient_name: string;
  patient_mobile: string;
  doctor_name: string | null;
  uploaded_by: "Doctor" | "Patient";
  file_name: string;
  file_url: string;
  file_type: string;
  uploaded_at: string;
}

export default function AdminDocumentsPage() {
  const { success: notifySuccess, error: notifyError } = useNotification();

  const [documents, setDocuments] = useState<AdminDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [uploadedByFilter, setUploadedByFilter] = useState<"" | "Patient" | "Doctor">("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (uploadedByFilter) params.set("uploadedBy", uploadedByFilter);
      const res = await fetch(`/api/documents/admin?${params.toString()}`);
      const result = await res.json();
      if (result.success) setDocuments(result.data);
      else notifyError("Failed to load documents");
    } catch {
      notifyError("Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [search, uploadedByFilter, notifyError]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      const result = await res.json();
      if (result.success) {
        setDocuments((prev) => prev.filter((d) => d.id !== id));
        notifySuccess("Document removed");
      } else {
        notifyError("Failed to delete document");
      }
    } catch {
      notifyError("Failed to delete document");
    } finally {
      setDeletingId(null);
      setDeleteConfirm(null);
    }
  };

  const isImage = (type: string) =>
    ["jpg", "jpeg", "png"].includes(type.toLowerCase());

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const patientCount = new Set(documents.map((d) => d.customer_id)).size;
  const patientUploads = documents.filter((d) => d.uploaded_by === "Patient").length;
  const doctorUploads = documents.filter((d) => d.uploaded_by === "Doctor").length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">
            Patient Documents
          </h2>
          <p className="text-gray-500 mt-1">
            All medical documents uploaded by patients and doctors
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: "Total Documents",
            value: documents.length,
            icon: FolderOpen,
            color: "text-teal-600",
            bg: "bg-teal-50",
          },
          {
            label: "Patients",
            value: patientCount,
            icon: Users,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
          {
            label: "By Patient",
            value: patientUploads,
            icon: Users,
            color: "text-green-600",
            bg: "bg-green-50",
          },
          {
            label: "By Doctor",
            value: doctorUploads,
            icon: Stethoscope,
            color: "text-purple-600",
            bg: "bg-purple-50",
          },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-3"
          >
            <div className={`${stat.bg} p-2.5 rounded-xl`}>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by patient, doctor, or file name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400 shrink-0" />
          <select
            value={uploadedByFilter}
            onChange={(e) =>
              setUploadedByFilter(e.target.value as "" | "Patient" | "Doctor")
            }
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          >
            <option value="">All Uploads</option>
            <option value="Patient">By Patient</option>
            <option value="Doctor">By Doctor</option>
          </select>
        </div>
      </motion.div>

      {/* Document Grid */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-6"
      >
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
            <FolderOpen className="h-12 w-12 opacity-40" />
            <p className="text-sm">No documents found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {documents.map((doc, index) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.02 * index }}
                className="border border-gray-100 rounded-xl overflow-hidden bg-white hover:shadow-md transition-shadow"
              >
                {/* Thumbnail */}
                <div className="h-32 bg-gray-50 flex items-center justify-center overflow-hidden relative">
                  {isImage(doc.file_type) ? (
                    <img
                      src={doc.file_url}
                      alt={doc.file_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <div className="bg-red-50 p-3 rounded-xl">
                        <FileText className="h-7 w-7 text-red-400" />
                      </div>
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
                        {doc.file_type}
                      </span>
                    </div>
                  )}
                  <span
                    className={`absolute top-2 left-2 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      doc.uploaded_by === "Doctor"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {doc.uploaded_by}
                  </span>
                </div>

                {/* Info */}
                <div className="px-3 py-2.5">
                  <p
                    className="text-xs font-semibold text-gray-800 truncate"
                    title={doc.file_name}
                  >
                    {doc.file_name}
                  </p>
                  <Link
                    href={`/admin/customers/${doc.customer_id}`}
                    className="text-[11px] text-teal-600 hover:underline truncate block mt-0.5"
                  >
                    {doc.patient_name}
                  </Link>
                  {doc.doctor_name && (
                    <p className="text-[10px] text-gray-400 truncate">
                      Dr. {doc.doctor_name}
                    </p>
                  )}
                  <p className="text-[10px] text-gray-400 mt-1">
                    {formatDate(doc.uploaded_at)}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex border-t border-gray-100">
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-medium text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    <Eye className="h-3 w-3" />
                    View
                  </a>
                  <div className="w-px bg-gray-100" />
                  {deleteConfirm === doc.id ? (
                    <div className="flex flex-1">
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="flex-1 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50 transition-colors"
                      >
                        No
                      </button>
                      <div className="w-px bg-gray-100" />
                      <button
                        onClick={() => handleDelete(doc.id)}
                        disabled={deletingId === doc.id}
                        className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        {deletingId === doc.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Yes
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(doc.id)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

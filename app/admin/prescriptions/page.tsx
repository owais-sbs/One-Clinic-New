"use client";

import { useNotification } from "@/lib/notification-context";
import { AdminPrescriptionForm } from "@/components/admin/prescription-form";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useState , useEffect, useMemo
} from "react";
import { useRouter } from "next/navigation";
function PrescriptionContent() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId");
  const customerId = searchParams.get("customerId");
  const prescriptionId = searchParams.get("prescriptionId");
  const pid = prescriptionId ? parseInt(prescriptionId, 10) : NaN;

  return (
    <AdminPrescriptionForm
      prefilledBookingId={bookingId ? parseInt(bookingId, 10) : undefined}
      prefilledCustomerId={customerId ? parseInt(customerId, 10) : undefined}
      prefilledPrescriptionId={Number.isFinite(pid) && pid > 0 ? pid : undefined}
    />
  );
}

interface Prescription {
  id: number;
  customer_id?: number | string;
  booking_id?: number | string;
  doctor_id?: number | string;
  created_at?: string;
  [key: string]: any;
}

export default function AdminPrescriptionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { error: notifyError } = useNotification();
  const [recentPrescriptions, setRecentPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const customerId = useMemo(() => searchParams.get("customerId"), [searchParams]);

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        const query = customerId
          ? `/api/prescription/getall?customer_id=${customerId}`
          : "/api/prescription/getall";
        const response = await fetch(query);
        const result = await response.json();
        if (result.success) {
          const allRows = Array.isArray(result.data) ? result.data : [];
          const scopedRows = customerId
            ? allRows.filter((rx: Prescription) => String(rx.customer_id) === customerId)
            : allRows;
          setRecentPrescriptions(scopedRows);
        }
      } catch (e) {
        console.error("Failed to load prescriptions:", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPrescriptions();
  }, [customerId, refreshKey]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this prescription?")) {
      return;
    }

    try {
      const response = await fetch(`/api/prescription/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (result.success) {
        setRefreshKey((prev) => prev + 1);
      } else {
        notifyError("Failed to delete prescription");
      }
    } catch (err) {
      console.error("Error deleting prescription:", err);
      notifyError("Failed to delete prescription");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Prescriptions
        </h2>
        <p className="text-muted-foreground mt-2">
          Upload and manage digital prescriptions for patients.
        </p>
      </div>

      <div className="w-full">
        <Suspense fallback={<div className="h-64 flex items-center justify-center">Loading...</div>}>
          <PrescriptionContent />
        </Suspense>
      </div>
    </div>
  );
}

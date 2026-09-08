"use client";

import { PrescriptionForm } from "@/components/doctor/prescription-form";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useNotification } from "@/lib/notification-context";

type Prescription = {
  id: number;
  booking_id: number;
  doctor_id: number;
  customer_id: number;
  prescription_file: string;
  prescription_pdf_url?: string | null;
  notes: string | null;
  created_at: string;
  bookings?: {
    booking_reference: string;
    customers?: {
      name: string;
    };
  };
};

export default function DoctorPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { getDoctorId } = useAuth();
  const { error: notifyError } = useNotification();

  useEffect(() => {
    fetchPrescriptions();
  }, [refreshKey, searchParams]);

  const fetchPrescriptions = async () => {
    try {
      const doctorId = getDoctorId();
      if (!doctorId) {
        console.error('No doctor ID found for current user');
        setIsLoading(false);
        return;
      }
      const customerId = searchParams.get("customerId");
      const query = customerId
        ? `/api/prescription/getall?doctor_id=${doctorId}&customer_id=${customerId}`
        : `/api/prescription/getall?doctor_id=${doctorId}`;
      const response = await fetch(query);
      const result = await response.json();

      if (result.success) {
        setPrescriptions(result.data);
      }
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this prescription?')) {
      return;
    }

    try {
      const response = await fetch(`/api/prescription/${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        setRefreshKey(prev => prev + 1);
      } else {
        notifyError('Failed to delete prescription');
      }
    } catch (err) {
      console.error('Error deleting prescription:', err);
      notifyError('Failed to delete prescription');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.back()}
          className="rounded-full shadow-sm shrink-0"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-text-primary">
            Prescriptions
          </h2>
          <p className="text-muted-foreground mt-2">
            Upload and manage digital prescriptions for your patients.
          </p>
        </div>
      </div>

      <div className="max-w-3xl">
          <Suspense
            fallback={
              <div className="h-64 flex items-center justify-center">
                Loading form...
              </div>
            }
          >
            <PrescriptionForm onSuccess={() => setRefreshKey(prev => prev + 1)} />
          </Suspense>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, Eye, Loader2, X, FileText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { DEFAULT_LIST_PAGE_SIZE } from "@/lib/list-pagination";
import { ListPagination } from "@/components/ui/list-pagination";

type PatientWithStats = {
  id: number;
  patient_id: string;
  customer_name: string;
  gender: string;
  age: number;
  phone: string;
  email: string;
  address: string;
  dob: string;
  total_visits: number;
  last_appointment: string;
  last_appointment_time: string;
};

export function DoctorPatientsTable() {
  const { getDoctorId } = useAuth();
  const router = useRouter();
  const [writingPrescriptionId, setWritingPrescriptionId] = useState<number | null>(null);

  const handleWritePrescription = async (patientId: number) => {
    setWritingPrescriptionId(patientId);
    try {
      const doctorId = getDoctorId();
      if (!doctorId) {
        alert("Doctor ID not found");
        return;
      }
      
      const response = await fetch(`/api/booking/getall?customer_id=${patientId}&doctor_id=${doctorId}&page=1&page_size=1`);
      const result = await response.json();
      
      if (result.success && result.data && result.data.length > 0) {
        const bookingId = result.data[0].id;
        router.push(`/doctor/prescriptions?bookingId=${bookingId}&customerId=${patientId}`);
      } else {
        alert("No booking found for this patient to write a prescription.");
      }
    } catch (error) {
      console.error("Error finding booking for prescription:", error);
      alert("Failed to locate patient booking.");
    } finally {
      setWritingPrescriptionId(null);
    }
  };

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [patients, setPatients] = useState<PatientWithStats[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, dateFrom, dateTo]);

  useEffect(() => {
    let cancelled = false;

    const fetchPatientsData = async () => {
      setLoading(true);
      try {
        const doctorId = getDoctorId();

        if (!doctorId) {
          if (!cancelled) {
            setPatients([]);
            setTotal(0);
            setLoading(false);
          }
          return;
        }

        const params = new URLSearchParams();
        params.set("doctor_id", String(doctorId));
        params.set("page", String(page));
        params.set("page_size", String(DEFAULT_LIST_PAGE_SIZE));
        if (debouncedSearch) params.set("q", debouncedSearch);
        if (dateFrom) params.set("date_from", dateFrom);
        if (dateTo) params.set("date_to", dateTo);

        const response = await fetch(`/api/doctor/getallpatientbydrID?${params.toString()}`);
        const result = await response.json();

        if (!cancelled && result.success) {
          setPatients(result.data);
          setTotal(typeof result.total === "number" ? result.total : (result.data?.length ?? 0));
        }
      } catch (error) {
        console.error("Error fetching patients data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchPatientsData();
    return () => {
      cancelled = true;
    };
  }, [getDoctorId, page, debouncedSearch, dateFrom, dateTo]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  if (loading && patients.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <Input
            placeholder="Search patients by name, ID, email, or phone..."
            className="pl-9 border-border bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={dateFrom === todayStr && dateTo === todayStr ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setDateFrom(todayStr);
              setDateTo(todayStr);
            }}
            className="h-9 text-sm"
          >
            Today
          </Button>
          <div className="flex items-center gap-1.5">
            <label className="text-sm text-muted-foreground whitespace-nowrap">From</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-white w-36 text-sm h-9"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-sm text-muted-foreground whitespace-nowrap">To</label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-white w-36 text-sm h-9"
            />
          </div>
          {(dateFrom || dateTo) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
              className="h-9 px-2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow className="border-border hover:bg-muted">
              <TableHead className="w-[120px] font-semibold text-text-secondary">
                Patient ID
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Patient Info
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Last Appointment
              </TableHead>
              <TableHead className="font-semibold text-text-secondary text-center">
                Total Visits
              </TableHead>
              <TableHead className="text-right font-semibold text-text-secondary">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {patients.length > 0 ? (
              patients.map((patient) => {
                return (
                  <TableRow key={patient.id} className="border-border/50">
                    <TableCell className="font-medium text-text-secondary">
                      {patient.patient_id}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border border-border/50 bg-muted text-primary font-medium">
                          <AvatarFallback className="bg-primary/5">
                            {getInitials(patient.customer_name || "Unknown")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="font-medium text-text-primary">
                            {patient.customer_name || "Unknown"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {patient.gender || "N/A"}, {patient.age ? `${patient.age} yrs` : "N/A"}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-text-secondary">
                      {formatDate(patient.last_appointment)}
                    </TableCell>
                    <TableCell className="text-center font-medium text-text-secondary">
                      <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm">
                        {patient.total_visits}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5"
                          asChild
                        >
                          <Link href={`/doctor/patients/${patient.id}`}>
                            <Eye className="h-3.5 w-3.5" />
                            View Profile
                          </Link>
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          className="h-8 gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-medium shadow-sm"
                          onClick={() => handleWritePrescription(patient.id)}
                          disabled={writingPrescriptionId !== null}
                        >
                          {writingPrescriptionId === patient.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileText className="h-3.5 w-3.5" />
                          )}
                          Write Prescription
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  {total === 0 ? "No patients found." : "No patients match your filters."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {!loading && (
        <ListPagination
          page={page}
          pageSize={DEFAULT_LIST_PAGE_SIZE}
          total={total}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

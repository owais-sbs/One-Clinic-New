"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  CalendarClock,
  Mail,
  Phone,
  Stethoscope,
  User,
  FileText,
} from "lucide-react";

const DAY_NAMES: Record<number, string> = {
  1: "Monday", 2: "Tuesday", 3: "Wednesday",
  4: "Thursday", 5: "Friday", 6: "Saturday", 7: "Sunday",
};

type DoctorService = {
  service_id: number;
  service_name: string;
  fee: number;
  fee_usd: number;
};

type Doctor = {
  id: number;
  doctor_name: string;
  email: string;
  mobile?: string;
  specialization: string;
  qualification?: string;
  experience_years?: number;
  status: boolean | string;
  profile_photo?: string | null;
  signature_path?: string | null;
  created_at?: string;
  services?: DoctorService[];
};

type Timing = {
  day_of_week: number;
  start_time: string;
  end_time: string;
  break_time?: string | null;
};

function getInitials(name: string) {
  return (name ?? "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
}

function isActive(status: boolean | string | undefined) {
  return status === true || status === "Active" || status === "active";
}

function formatTime(t: string) {
  if (!t) return "—";
  const [h, m] = t.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 || 12;
  return `${display}:${m} ${ampm}`;
}

export default function DoctorProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [timings, setTimings] = useState<Timing[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [docRes, timRes] = await Promise.all([
          fetch(`/api/doctor/getall`),
          fetch(`/api/doctor/gettimings?doctor_id=${id}`),
        ]);
        const docJson = await docRes.json();
        const timJson = await timRes.json();

        if (docJson?.success && Array.isArray(docJson.data)) {
          const found = docJson.data.find(
            (d: Doctor) => String(d.id) === String(id)
          );
          if (found) {
            setDoctor(found);
          } else {
            setNotFound(true);
          }
        } else {
          setNotFound(true);
        }

        if (timJson?.success && Array.isArray(timJson.data)) {
          setTimings(timJson.data);
        }
      } catch (e) {
        console.error("Error loading doctor profile:", e);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (notFound || !doctor) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-muted-foreground">
        <Stethoscope className="h-12 w-12 opacity-30" />
        <p className="text-base font-medium">Doctor not found</p>
        <Button variant="outline" onClick={() => router.push("/admin/doctors")}>
          Back to Doctors List
        </Button>
      </div>
    );
  }

  const active = isActive(doctor.status);
  const primaryService = doctor.services?.[0];

  // Group timings by day
  const timingsByDay = timings.reduce<Record<number, Timing[]>>((acc, t) => {
    if (!acc[t.day_of_week]) acc[t.day_of_week] = [];
    acc[t.day_of_week].push(t);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Back + Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          className="rounded-full shadow-sm shrink-0"
          onClick={() => router.push("/admin/doctors")}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-text-primary">
            Doctor Profile
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Full profile and schedule for {doctor.doctor_name}
          </p>
        </div>
      </div>

      {/* Profile Header Card */}
      <Card className="shadow-sm border-border">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <Avatar className="h-24 w-24 border-2 border-border shadow-sm bg-muted">
              {doctor.profile_photo && (
                <AvatarImage src={doctor.profile_photo} alt={doctor.doctor_name} />
              )}
              <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
                {getInitials(doctor.doctor_name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <h3 className="text-2xl font-bold text-text-primary">
                  {doctor.doctor_name}
                </h3>
                <Badge
                  className={`w-fit mx-auto sm:mx-0 ${
                    active
                      ? "bg-success/20 text-success"
                      : "bg-danger/20 text-danger"
                  } shadow-none font-medium`}
                >
                  {active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-1">{doctor.specialization}</p>
              {doctor.qualification && (
                <p className="text-sm text-text-secondary mt-0.5">
                  {doctor.qualification}
                </p>
              )}
              <div className="flex flex-wrap justify-center sm:justify-start gap-4 mt-3">
                {doctor.email && (
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Mail className="h-3.5 w-3.5" />
                    {doctor.email}
                  </span>
                )}
                {doctor.mobile && (
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {doctor.mobile}
                  </span>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 shrink-0"
              onClick={() => router.push(`/admin/doctors/${id}/schedule`)}
            >
              <CalendarClock className="h-4 w-4" />
              Manage Schedule
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Professional Information */}
        <Card className="shadow-sm border-border">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-primary" />
              Professional Information
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            <InfoRow label="Doctor ID" value={`#${doctor.id}`} />
            <InfoRow label="Specialization" value={doctor.specialization} />
            <InfoRow label="Qualification" value={doctor.qualification} />
            <InfoRow
              label="Experience"
              value={
                doctor.experience_years != null
                  ? `${doctor.experience_years} years`
                  : undefined
              }
            />
            {doctor.services && doctor.services.length > 0 && (
              <div className="flex justify-between items-start py-1 border-b border-border/50 last:border-0">
                <span className="text-sm text-muted-foreground">Services</span>
                <div className="flex flex-col items-end gap-1">
                  {doctor.services.map((s) => (
                    <span key={s.service_id} className="text-sm font-medium text-text-primary">
                      {s.service_name}
                      {s.fee > 0 && (
                        <span className="text-muted-foreground font-normal ml-1">
                          (₹{s.fee})
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <InfoRow
              label="Joining Date"
              value={
                doctor.created_at
                  ? new Date(doctor.created_at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : undefined
              }
            />
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card className="shadow-sm border-border">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            <InfoRow label="Email" value={doctor.email} />
            <InfoRow label="Phone" value={doctor.mobile} />
            <InfoRow
              label="Status"
              value={
                <Badge
                  className={`${
                    active
                      ? "bg-success/20 text-success"
                      : "bg-danger/20 text-danger"
                  } shadow-none font-medium text-xs`}
                >
                  {active ? "Active" : "Inactive"}
                </Badge>
              }
            />
          </CardContent>
        </Card>
      </div>

      {/* Schedule */}
      <Card className="shadow-sm border-border">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            Weekly Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {timings.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              No schedule configured yet.
            </p>
          ) : (
            <div className="space-y-2">
              {Object.entries(timingsByDay)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([day, slots]) => (
                  <div
                    key={day}
                    className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 py-2 border-b border-border/50 last:border-0"
                  >
                    <span className="text-sm font-medium text-text-primary w-28 shrink-0">
                      {DAY_NAMES[Number(day)]}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {slots.map((slot, i) => (
                        <span
                          key={i}
                          className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-md"
                        >
                          {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                          {slot.break_time && (
                            <span className="text-muted-foreground ml-1">
                              (break {formatTime(slot.break_time)})
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Signature */}
      <Card className="shadow-sm border-border">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            Signature
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {doctor.signature_path ? (
            <div className="border border-border rounded-lg p-4 bg-muted/20 inline-block">
              <img
                src={doctor.signature_path}
                alt="Doctor signature"
                className="max-h-24 max-w-xs object-contain"
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No signature uploaded</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | React.ReactNode;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex justify-between items-center py-1 border-b border-border/50 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-text-primary text-right">{value}</span>
    </div>
  );
}

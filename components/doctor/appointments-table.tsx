"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Search,
  MoreVertical,
  Video,
  FileUp,
  Eye,
  CalendarClock,
} from "lucide-react";
import Link from "next/link";
import { DoctorRescheduleDialog } from "@/components/doctor/reschedule-dialog";

const appointmentsData = [
  {
    id: "APT-01",
    patientName: "Sarah Johnson",
    service: "General Consultation",
    time: "10:00 AM",
    date: "12 Mar 2026",
    status: "Waiting",
    email: "sarah.j@example.com",
  },
  {
    id: "APT-02",
    patientName: "Michael Chen",
    service: "Follow-up",
    time: "11:30 AM",
    date: "12 Mar 2026",
    status: "Scheduled",
    email: "mchen@example.com",
  },
  {
    id: "APT-03",
    patientName: "Emily Davis",
    service: "Prescription Renewal",
    time: "02:00 PM",
    date: "12 Mar 2026",
    status: "Scheduled",
    email: "emily.d@example.com",
  },
  {
    id: "APT-04",
    patientName: "James Wilson",
    service: "Lab Results Review",
    time: "04:15 PM",
    date: "12 Mar 2026",
    status: "Scheduled",
    email: "jwilson@example.com",
  },
  {
    id: "APT-05",
    patientName: "Linda Brown",
    service: "Annual Checkup",
    time: "09:00 AM",
    date: "13 Mar 2026",
    status: "Scheduled",
    email: "lbrown@example.com",
  },
  {
    id: "APT-06",
    patientName: "David Lee",
    service: "Specialist Consultation",
    time: "10:30 AM",
    date: "13 Mar 2026",
    status: "Scheduled",
    email: "dlee@example.com",
  },
  {
    id: "APT-07",
    patientName: "Anita Perez",
    service: "Vaccination Setup",
    time: "01:00 PM",
    date: "13 Mar 2026",
    status: "Scheduled",
    email: "aperez@example.com",
  },
  {
    id: "APT-08",
    patientName: "William Taylor",
    service: "General Consultation",
    time: "03:00 PM",
    date: "13 Mar 2026",
    status: "Scheduled",
    email: "wtaylor@example.com",
  },
  {
    id: "APT-09",
    patientName: "Sarah Johnson",
    service: "Follow-up",
    time: "11:00 AM",
    date: "10 Mar 2026",
    status: "Completed",
    email: "sarah.j@example.com",
  },
  {
    id: "APT-10",
    patientName: "Robert Miller",
    service: "Dietary Consultation",
    time: "09:30 AM",
    date: "10 Mar 2026",
    status: "Completed",
    email: "rmiller@example.com",
  },
];

type AppointmentRow = (typeof appointmentsData)[0];

export function DoctorAppointmentsTable() {
  const [search, setSearch] = useState("");
  const [rescheduleTarget, setRescheduleTarget] =
    useState<AppointmentRow | null>(null);

  const filteredAppointments = appointmentsData.filter(
    (appt) =>
      appt.patientName.toLowerCase().includes(search.toLowerCase()) ||
      appt.id.toLowerCase().includes(search.toLowerCase()) ||
      appt.service.toLowerCase().includes(search.toLowerCase()),
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Waiting":
        return "bg-warning/20 text-warning hover:bg-warning/20";
      case "Scheduled":
        return "bg-info/20 text-info hover:bg-info/20";
      case "Completed":
        return "bg-green-100 text-green-700 hover:bg-green-100";
      case "Cancelled":
        return "bg-danger/20 text-danger hover:bg-danger/20";
      default:
        return "bg-muted text-text-secondary hover:bg-muted";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <Input
            placeholder="Search patients, ID, service..."
            className="pl-9 border-border bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow className="border-border hover:bg-muted">
              <TableHead className="w-[100px] font-semibold text-text-secondary">
                Appt ID
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Patient
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Service
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Date & Time
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Status
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Meeting
              </TableHead>
              <TableHead className="text-right font-semibold text-text-secondary">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAppointments.length > 0 ? (
              filteredAppointments.map((appt) => (
                <TableRow key={appt.id} className="border-border/50">
                  <TableCell className="font-medium text-text-secondary">
                    {appt.id}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 border border-border/50 bg-muted text-xs text-primary font-medium">
                        <AvatarFallback className="bg-primary/5">
                          {getInitials(appt.patientName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="font-medium text-text-primary">
                          {appt.patientName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {appt.email}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-text-secondary">
                    {appt.service}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-text-primary">
                        {appt.date}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {appt.time}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`${getStatusColor(appt.status)} shadow-none font-medium`}
                    >
                      {appt.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      className={`h-8 gap-1.5 ${appt.status === "Completed" ? "opacity-50 cursor-not-allowed" : "text-primary border-primary/20 hover:bg-primary/5"}`}
                      disabled={appt.status === "Completed"}
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join
                    </Button>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="h-8 w-8 p-0 text-text-muted"
                        >
                          <span className="sr-only">Open menu</span>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-[200px]">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer gap-2">
                          <Eye className="h-4 w-4 text-text-muted" />
                          View Patient
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer gap-2"
                          asChild
                        >
                          <Link
                            href={`/doctor/prescriptions`}
                          >
                            <FileUp className="h-4 w-4 text-text-muted" />
                            Upload Prescription
                          </Link>
                        </DropdownMenuItem>
                        {appt.status !== "Completed" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="cursor-pointer gap-2 text-primary focus:text-primary"
                              onClick={() => setRescheduleTarget(appt)}
                            >
                              <CalendarClock className="h-4 w-4" />
                              Request Reschedule
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground"
                >
                  No appointments found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {filteredAppointments.length > 0 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div>
            Showing 1-{filteredAppointments.length} of{" "}
            {filteredAppointments.length} appointments
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          </div>
        </div>
      )}

      {rescheduleTarget && (
        <DoctorRescheduleDialog
          open={!!rescheduleTarget}
          onOpenChange={(open) => {
            if (!open) setRescheduleTarget(null);
          }}
          appointment={rescheduleTarget}
        />
      )}
    </div>
  );
}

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
import { Search, Filter, Download } from "lucide-react";

const historyData = [
  {
    id: "LOG-1025",
    date: "12 Mar 2026",
    time: "11:00 AM",
    patient: "Sarah Johnson",
    service: "General Consultation",
    status: "Completed",
    hasPrescription: true,
    rxId: "RX-105",
  },
  {
    id: "LOG-1024",
    date: "12 Mar 2026",
    time: "09:30 AM",
    patient: "Michael Chen",
    service: "Follow-up",
    status: "Completed",
    hasPrescription: true,
    rxId: "RX-104",
  },
  {
    id: "LOG-1023",
    date: "11 Mar 2026",
    time: "04:15 PM",
    patient: "Linda Brown",
    service: "Lab Results Review",
    status: "Completed",
    hasPrescription: true,
    rxId: "RX-103",
  },
  {
    id: "LOG-1022",
    date: "11 Mar 2026",
    time: "02:00 PM",
    patient: "David Lee",
    service: "Specialist Consultation",
    status: "Cancelled",
    hasPrescription: false,
  },
  {
    id: "LOG-1021",
    date: "10 Mar 2026",
    time: "03:30 PM",
    patient: "James Wilson",
    service: "General Consultation",
    status: "Completed",
    hasPrescription: false,
  },
  {
    id: "LOG-1020",
    date: "10 Mar 2026",
    time: "01:00 PM",
    patient: "Anita Perez",
    service: "Vaccination Setup",
    status: "Completed",
    hasPrescription: false,
  },
  {
    id: "LOG-1019",
    date: "09 Mar 2026",
    time: "10:30 AM",
    patient: "William Taylor",
    service: "Annual Checkup",
    status: "Completed",
    hasPrescription: true,
    rxId: "RX-101",
  },
  {
    id: "LOG-1018",
    date: "09 Mar 2026",
    time: "09:00 AM",
    patient: "Emily Davis",
    service: "Prescription Renewal",
    status: "Completed",
    hasPrescription: true,
    rxId: "RX-100",
  },
];

export default function DoctorHistoryPage() {
  const [search, setSearch] = useState("");

  const filteredHistory = historyData.filter(
    (log) =>
      log.patient.toLowerCase().includes(search.toLowerCase()) ||
      log.service.toLowerCase().includes(search.toLowerCase()),
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-success/20 text-success font-medium";
      case "Cancelled":
        return "bg-danger/20 text-danger font-medium";
      default:
        return "bg-muted text-text-secondary font-medium";
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-text-primary">
            Activity History
          </h2>
          <p className="text-muted-foreground mt-2">
            Review past appointments, patient visits, and sent prescriptions.
          </p>
        </div>

        <Button variant="outline" className="gap-2 shadow-sm whitespace-nowrap">
          <Download className="h-4 w-4" /> Export Records
        </Button>
      </div>

      <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border/50 flex flex-col md:flex-row gap-4 items-center justify-between bg-muted/50">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <Input
              placeholder="Search by patient name or service..."
              className="pl-9 bg-white border-border"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <Button
              variant="outline"
              className="w-full md:w-auto gap-2 bg-white"
            >
              <Filter className="h-4 w-4" /> Filter by Date
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader className="bg-muted">
            <TableRow className="border-border hover:bg-muted">
              <TableHead className="font-semibold text-text-secondary w-[160px]">
                Date & Time
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Patient
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Service
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Status
              </TableHead>
              <TableHead className="font-semibold text-text-secondary">
                Prescription
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredHistory.length > 0 ? (
              filteredHistory.map((log) => (
                <TableRow key={log.id} className="border-border/50">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-text-primary">
                        {log.date}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {log.time}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-text-primary">
                    {log.patient}
                  </TableCell>
                  <TableCell className="text-text-secondary">
                    {log.service}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`${getStatusColor(log.status)} shadow-none hover:${getStatusColor(log.status)}`}
                    >
                      {log.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {log.hasPrescription ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-light text-primary border border-primary/20">
                        {log.rxId}
                      </span>
                    ) : (
                      <span className="text-text-muted text-sm italic">
                        None
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  No activity found matching your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {filteredHistory.length > 0 && (
          <div className="p-4 border-t border-border/50 flex items-center justify-between text-sm text-muted-foreground bg-muted/50">
            <div>
              Showing 1-{filteredHistory.length} of {filteredHistory.length}{" "}
              records
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled className="bg-white">
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled className="bg-white">
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  MoreHorizontal,
  Search,
  Pencil,
  CalendarClock,
  Eye,
  X,
  Trash2,
  MessageCircle,
  Video,
} from "lucide-react";
import Link from "next/link";
import { AddEditDoctorModal } from "./add-edit-doctor-modal";
import { DEFAULT_LIST_PAGE_SIZE } from "@/lib/list-pagination";
import { ListPagination } from "@/components/ui/list-pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isFreeConsultationServiceName } from "@/lib/free-consultation-service";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useNotification } from "@/lib/notification-context";

type DoctorRow = {
  id: number;
  doctor_name: string;
  email?: string | null;
  specialization: string;
  mobile: string;
  status: boolean | string;
  profile_photo?: string | null;
  services?: { service_name: string }[];
};

export function DoctorTable() {
  const { success, error, warning, info } = useNotification();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [data, setData] = useState<DoctorRow[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [listVersion, setListVersion] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);

  const [deleteTarget, setDeleteTarget] = useState<DoctorRow | null>(null);
  const [credentialsTarget, setCredentialsTarget] = useState<DoctorRow | null>(null);
  const [credentialsPassword, setCredentialsPassword] = useState("");
  const [zoomTarget, setZoomTarget] = useState<DoctorRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [sendingCredentials, setSendingCredentials] = useState(false);
  const [zoomSending, setZoomSending] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, dateFrom, dateTo, statusFilter]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("page", String(currentPage));
        params.set("page_size", String(DEFAULT_LIST_PAGE_SIZE));
        if (debouncedSearch) params.set("q", debouncedSearch);
        if (dateFrom) params.set("created_from", dateFrom);
        if (dateTo) params.set("created_to", dateTo);
        if (statusFilter !== "all") params.set("status_filter", statusFilter);

        const response = await fetch(`/api/doctor/getall?${params.toString()}`);
        const result = await response.json();

        if (!cancelled && result.success) {
          setData(result.data as DoctorRow[]);
          setTotal(typeof result.total === "number" ? result.total : (result.data?.length ?? 0));
        }
      } catch (error) {
        console.error("Error fetching doctors:", error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [currentPage, debouncedSearch, dateFrom, dateTo, statusFilter, listVersion]);

  const getStatusBadgeVariant = (status: boolean | string) => {
    const active = status === true || status === "Active";
    return active ? "default" : "destructive";
  };

  const getStatusLabel = (status: boolean | string) => {
    if (status === true || status === "Active") return "Active";
    return "Inactive";
  };

  const isInactiveForSchedule = (doctor: DoctorRow) =>
    doctor.status === false || doctor.status === "Inactive";

  const handleEdit = (doctor: DoctorRow) => {
    setSelectedDoctor(doctor);
    setIsModalOpen(true);
  };

  const handleModalSuccess = () => {
    setListVersion((v) => v + 1);
  };

  const handleDeleteDoctor = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/doctor/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        error(typeof json.error === "string" ? json.error : "Could not remove doctor");
        return;
      }
      success("Doctor removed from the directory. Past bookings are unchanged.");
      setDeleteTarget(null);
      setListVersion((v) => v + 1);
    } catch {
      error("Could not remove doctor");
    } finally {
      setDeleting(false);
    }
  };

  const handleSendCredentials = async () => {
    if (!credentialsTarget) return;
    setSendingCredentials(true);
    try {
      const res = await fetch("/api/doctor/send-credentials-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctor_id: credentialsTarget.id,
          ...(credentialsPassword.trim() ? { password: credentialsPassword.trim() } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        error(typeof json.error === "string" ? json.error : "Could not send credentials");
        return;
      }
      if (typeof json.warning === "string") {
        warning(json.warning);
      } else {
        success(
          typeof json.message === "string" ? json.message : "Credentials sent via WhatsApp",
        );
      }
      setCredentialsTarget(null);
      setCredentialsPassword("");
    } catch {
      error("Could not send credentials");
    } finally {
      setSendingCredentials(false);
    }
  };

  const handleZoomResend = async () => {
    if (!zoomTarget?.email?.trim()) {
      error("Doctor has no email");
      return;
    }
    setZoomSending(true);
    try {
      const res = await fetch("/api/zoom/users/resend-invitation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: zoomTarget.email.trim(),
          doctor_name: zoomTarget.doctor_name,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        error(typeof json.error === "string" ? json.error : "Zoom request failed");
        return;
      }
      const descParts = [
        typeof json.notice === "string" ? json.notice : "",
        typeof json.delivery_note === "string" ? json.delivery_note : "",
      ].filter(Boolean);
      const desc =
        descParts.length > 0 ? { description: descParts.join(" ") } : undefined;

      if (json.already_active) {
        info(
          typeof json.message === "string"
            ? json.message
            : "This Zoom user is already active.",
          desc,
        );
      } else {
        success(
          typeof json.message === "string"
            ? json.message
            : "Zoom invitation processed.",
          desc,
        );
      }
      setZoomTarget(null);
    } catch {
      error("Could not resend Zoom invitation");
    } finally {
      setZoomSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search doctors by name, email, or specialization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label className="text-sm text-muted-foreground whitespace-nowrap">Joined from</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-white w-36 text-sm"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-sm text-muted-foreground whitespace-nowrap">To</label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-white w-36 text-sm"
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
              className="h-8 px-2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Status</span>
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as "all" | "active" | "inactive")}
            >
              <SelectTrigger className="w-[140px] h-9 bg-white">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="rounded-md border bg-white shadow-sm overflow-x-auto w-full">
        <Table className="min-w-[1100px]">
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-[120px] font-semibold">Doctor ID</TableHead>
              <TableHead className="w-[250px] font-semibold">Doctor Name</TableHead>
              <TableHead className="font-semibold">Specialization</TableHead>
              <TableHead className="font-semibold">Services</TableHead>
              <TableHead className="font-semibold">Mobile</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="text-right font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground"
                >
                  Loading doctors...
                </TableCell>
              </TableRow>
            ) : data.length > 0 ? (
              data.map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell className="text-sm font-semibold text-teal-600 text-left">
                    {doctor.id}
                  </TableCell>
                  <TableCell className="font-medium text-text-primary text-left">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full overflow-hidden bg-blue-100 flex items-center justify-center text-blue-700 text-sm font-semibold">
                        {doctor.profile_photo ? (
                          <img
                            src={doctor.profile_photo}
                            alt={doctor.doctor_name}
                            className="h-full w-full object-contain object-center"
                          />
                        ) : (
                          doctor.doctor_name?.charAt(0) || "D"
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span>{doctor.doctor_name}</span>
                        {Array.isArray(doctor.services) &&
                          doctor.services.some((s: any) =>
                            isFreeConsultationServiceName(s.service_name || "")
                          ) && (
                            <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-100">
                              Free Consultation
                            </Badge>
                          )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{doctor.specialization}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {doctor.services && doctor.services.length > 0 ? (
                        doctor.services.map((s, i) => (
                          <span key={i} className="inline-flex items-center rounded-full bg-primary-light text-primary text-xs px-2 py-0.5 font-medium">
                            {s.service_name}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
  {doctor.mobile || "—"}
</TableCell>
                  <TableCell>
                    <Badge
                      variant={getStatusBadgeVariant(doctor.status) as "default" | "destructive"}
                      className="font-medium rounded-sm"
                    >
                      {getStatusLabel(doctor.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-2">
                      {isInactiveForSchedule(doctor) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs bg-primary-light text-primary border-primary/20 hover:bg-primary/10 gap-1.5"
                          asChild
                        >
                          <Link href={`/admin/doctors/${doctor.id}/schedule`}>
                            <CalendarClock className="h-3.5 w-3.5" />
                            Manage Working Hours
                          </Link>
                        </Button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 p-0"
                          >
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4 text-text-muted" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[220px]">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/admin/doctors/${doctor.id}`}
                              className="cursor-pointer flex items-center"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Profile
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleEdit(doctor)}
                            className="cursor-pointer flex items-center"
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit Doctor
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/admin/doctors/${doctor.id}/schedule`}
                              className="cursor-pointer flex items-center"
                            >
                              <CalendarClock className="mr-2 h-4 w-4" />
                              Manage Working Hours
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setCredentialsTarget(doctor);
                              setCredentialsPassword("");
                            }}
                            className="cursor-pointer flex items-center"
                          >
                            <MessageCircle className="mr-2 h-4 w-4" />
                            Send login via WhatsApp
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setZoomTarget(doctor)}
                            disabled={!doctor.email}
                            className="cursor-pointer flex items-center"
                          >
                            <Video className="mr-2 h-4 w-4" />
                            Resend Zoom activation email
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(doctor)}
                            className="cursor-pointer flex items-center text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Remove doctor
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-muted-foreground"
                >
                  No doctors found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {!isLoading && (
        <ListPagination
          page={currentPage}
          pageSize={DEFAULT_LIST_PAGE_SIZE}
          total={total}
          onPageChange={setCurrentPage}
        />
      )}

      {isModalOpen && (
        <AddEditDoctorModal
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          doctor={selectedDoctor}
          onSuccess={handleModalSuccess}
        />
      )}

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove doctor</DialogTitle>
            <DialogDescription>
              This hides{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.doctor_name}
              </span>{" "}
              from lists and disables their login. Existing bookings and prescriptions stay in the
              system for your records.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteDoctor} disabled={deleting}>
              {deleting ? "Removing…" : "Remove doctor"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!credentialsTarget}
        onOpenChange={(o) => {
          if (!o) {
            setCredentialsTarget(null);
            setCredentialsPassword("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send login via WhatsApp</DialogTitle>
            <DialogDescription>
              Updates this doctor&apos;s password (or generates a random one) and sends their email
              and password to their mobile on WhatsApp. Leave the password blank to auto-generate.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="cred-password">New password (optional)</Label>
            <Input
              id="cred-password"
              type="password"
              autoComplete="new-password"
              placeholder="Leave blank to generate"
              value={credentialsPassword}
              onChange={(e) => setCredentialsPassword(e.target.value)}
              className="bg-white"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setCredentialsTarget(null);
                setCredentialsPassword("");
              }}
              disabled={sendingCredentials}
            >
              Cancel
            </Button>
            <Button onClick={handleSendCredentials} disabled={sendingCredentials}>
              {sendingCredentials ? "Sending…" : "Send & update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!zoomTarget} onOpenChange={(o) => !o && setZoomTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Resend Zoom activation email</DialogTitle>
            <DialogDescription>
              For pending accounts we remove the Zoom user and create them again so Zoom sends a
              fresh activation email to{" "}
              <span className="font-medium text-foreground">{zoomTarget?.email || "—"}</span>. If
              the user is already active, you will see a message instead.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setZoomTarget(null)} disabled={zoomSending}>
              Cancel
            </Button>
            <Button onClick={handleZoomResend} disabled={zoomSending || !zoomTarget?.email}>
              {zoomSending ? "Sending…" : "Resend email"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

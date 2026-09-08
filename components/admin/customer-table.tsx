"use client";

import React, { useState, useEffect } from "react";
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
  Search,
  MoreHorizontal,
  Eye,
  RefreshCw,
  Loader2,
  X,
  Trash2,
  Pencil,
} from "lucide-react";
import Link from "next/link";
import { AddCustomerModal } from "./add-customer-modal";
import { BookAppointmentModal } from "./book-appointment-modal";
import { DEFAULT_LIST_PAGE_SIZE } from "@/lib/list-pagination";
import { ListPagination } from "@/components/ui/list-pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNotification } from "@/lib/notification-context";

interface Customer {
  id: number;
  name: string;
  mobile: string;
  email: string;
  address?: string;
  age?: number;
  gender?: string;
  status: boolean;
  prefix?: string;
  case_about?: string;
}

export function CustomerTable() {
  const { success, error: notifyError } = useNotification();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [data, setData] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [listVersion, setListVersion] = useState(0);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showBookAppointmentModal, setShowBookAppointmentModal] =
    useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );
  const [removeTarget, setRemoveTarget] = useState<Customer | null>(null);
  const [removing, setRemoving] = useState(false);
  const [editTarget, setEditTarget] = useState<Customer | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, dateFrom, dateTo, statusFilter]);

  useEffect(() => {
    let cancelled = false;

    const fetchCustomers = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        params.set("page", String(currentPage));
        params.set("page_size", String(DEFAULT_LIST_PAGE_SIZE));
        if (debouncedSearch) params.set("q", debouncedSearch);
        if (dateFrom) params.set("created_from", dateFrom);
        if (dateTo) params.set("created_to", dateTo);
        if (statusFilter !== "all") params.set("status_filter", statusFilter);

        const response = await fetch(`/api/customer/getall?${params.toString()}`);
        const result = await response.json();

        if (!cancelled && result.success) {
          setData(result.data);
          setTotal(typeof result.total === "number" ? result.total : (result.data?.length ?? 0));
        }
      } catch (error) {
        console.error("Error fetching customers:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchCustomers();
    return () => {
      cancelled = true;
    };
  }, [currentPage, debouncedSearch, dateFrom, dateTo, statusFilter, listVersion]);

  const handleAddCustomer = () => {
    setListVersion((v) => v + 1);
  };

  const handleBookAppointmentClick = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowBookAppointmentModal(true);
  };

  const handleRemovePatient = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      const res = await fetch(`/api/customer/${removeTarget.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(typeof json.error === "string" ? json.error : "Could not remove patient");
        return;
      }
      success(
        typeof json.message === "string"
          ? json.message
          : "Patient removed from the directory. Past bookings are unchanged.",
      );
      setRemoveTarget(null);
      setListVersion((v) => v + 1);
    } catch {
      notifyError("Could not remove patient");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients by name, email, or phone..."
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
              onClick={() => { setDateFrom(""); setDateTo(""); }}
              className="h-8 px-2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
          <Button
            onClick={() => setShowAddCustomerModal(true)}
            className="bg-teal-500 hover:bg-teal-600"
          >
            + Add Patient
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-white shadow-sm overflow-x-auto w-full">
        <Table className="min-w-[1100px]">
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-[120px] font-semibold">Patient ID / Sno</TableHead>
              <TableHead className="w-[200px] font-semibold">Patient Name</TableHead>
              <TableHead className="font-semibold">Phone</TableHead>
              <TableHead className="font-semibold">Email</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="text-right font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  <div className="flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
                    <span className="ml-2 text-muted-foreground">
                      Loading customers...
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : data.length > 0 ? (
              data.map((customer, index) => (
                <React.Fragment key={customer.id}>
                  <TableRow className="hover:bg-gray-50">
                    <TableCell className="text-sm font-semibold text-teal-600">
                      {customer.id}
                    </TableCell>
                    <TableCell className="font-medium text-text-primary text-left">
                      {customer.prefix ? customer.prefix + " " : ""}{customer.name}
                    </TableCell>
                    <TableCell>{customer.mobile}</TableCell>
                    <TableCell>{customer.email}</TableCell>
                    <TableCell>
                      <Badge
                        variant={customer.status === false ? "secondary" : "default"}
                        className="font-medium rounded-sm"
                      >
                        {customer.status === false ? "Inactive" : "Active"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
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
                        <DropdownMenuContent align="end" className="w-[200px]">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/admin/customers/${customer.id}`}
                              className="cursor-pointer flex items-center"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Profile
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer flex items-center"
                            onClick={() => setEditTarget(customer)}
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit Patient
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              href={customer.id ? `/admin/prescriptions?customerId=${customer.id}` : `/admin/prescriptions`}
                              className="cursor-pointer flex items-center"
                            >
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Write Prescription
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer flex items-center"
                            onClick={() => handleBookAppointmentClick(customer)}
                          >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Book Appointment
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="cursor-pointer flex items-center text-destructive focus:text-destructive"
                            onClick={() => setRemoveTarget(customer)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Remove patient
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-muted-foreground"
                >
                  No customers found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {!loading && (
        <ListPagination
          page={currentPage}
          pageSize={DEFAULT_LIST_PAGE_SIZE}
          total={total}
          onPageChange={setCurrentPage}
        />
      )}

      <AddCustomerModal
        open={showAddCustomerModal}
        onOpenChange={setShowAddCustomerModal}
        onSubmit={handleAddCustomer}
      />

      <AddCustomerModal
        open={!!editTarget}
        onOpenChange={(o) => !o && setEditTarget(null)}
        editCustomer={editTarget ?? undefined}
        onSubmit={() => {
          setEditTarget(null);
          setListVersion((v) => v + 1);
        }}
      />

      <BookAppointmentModal
        open={showBookAppointmentModal}
        onOpenChange={setShowBookAppointmentModal}
        customer={selectedCustomer}
        onSuccess={() => setListVersion((v) => v + 1)}
      />

      <Dialog open={!!removeTarget} onOpenChange={(o) => !o && setRemoveTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove patient</DialogTitle>
            <DialogDescription>
              This hides{" "}
              <span className="font-medium text-foreground">
                {removeTarget?.name}
              </span>{" "}
              from the patient directory. Existing appointments and records stay in the system.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setRemoveTarget(null)} disabled={removing}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleRemovePatient} disabled={removing}>
              {removing ? "Removing…" : "Remove patient"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

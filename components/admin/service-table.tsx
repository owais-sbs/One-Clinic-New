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
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { AddEditServiceModal } from "./add-edit-service-modal";
import { isFreeConsultationServiceName } from "@/lib/free-consultation-service";
import { useNotification } from "@/lib/notification-context";

export function ServiceTable() {
  const { success: notifySuccess, error: notifyError } = useNotification();
  const [search, setSearch] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<any>(null);

  const itemsPerPage = 15;

  const fetchServices = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/service/servicegetall");
      const services = await response.json();
      console.log("Fetched services:", services);
      // Ensure we always set an array
      setData(Array.isArray(services) ? services : []);
    } catch (error) {
      console.error("Failed to fetch services:", error);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const filteredData = data.filter(
    (item) =>
      item.service_name?.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSort = () => {
    const sorted = [...data].sort((a, b) => {
      if (sortOrder === "asc") return a.service_name.localeCompare(b.service_name);
      return b.service_name.localeCompare(a.service_name);
    });
    setData(sorted);
    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
  };

  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const handleEdit = (service: any) => {
    setSelectedService(service);
    setIsModalOpen(true);
  };

  const handleDelete = async (service: any) => {
    if (isFreeConsultationServiceName(service.service_name || "")) {
      notifyError("This service is mandatory and cannot be deleted.");
      return;
    }
    if (!confirm(`Delete "${service.service_name}"? This cannot be undone.`)) return;

    setDeletingId(service.id);
    try {
      const res = await fetch(`/api/service/delete/${service.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        notifyError(json.error || "Failed to delete service.");
        return;
      }
      setData((prev) => prev.filter((s) => s.id !== service.id));
      notifySuccess("Service deleted successfully.");
    } catch {
      notifyError("Failed to delete service. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleModalSuccess = () => {
    fetchServices();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="relative w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search services..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-8 bg-white"
          />
        </div>
      </div>

      <div className="rounded-md border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-[300px]">
                <Button
                  variant="ghost"
                  onClick={handleSort}
                  className="px-0 font-semibold hover:bg-transparent"
                >
                  Service Name
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
              </TableHead>
              <TableHead>Price (INR / USD)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-24 text-center text-muted-foreground"
                >
                  Loading services...
                </TableCell>
              </TableRow>
            ) : paginatedData.length > 0 ? (
              paginatedData.map((service) => (
                <TableRow key={service.id}>
                  <TableCell className="font-medium text-text-primary">
                    <div className="flex items-center gap-2">
                      <span>{service.service_name}</span>
                      {isFreeConsultationServiceName(service.service_name || "") && (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                          Mandatory
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {service.price != null ? `₹${service.price}` : "-"} / {service.usd_price != null ? `$${service.usd_price}` : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        service.status ? "default" : "secondary"
                      }
                      className="font-medium rounded-sm"
                    >
                      {service.status ? "Active" : "Inactive"}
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
                      <DropdownMenuContent align="end" className="w-[160px]">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleEdit(service)}
                          className="cursor-pointer flex items-center"
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit Service
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(service)}
                          disabled={deletingId === service.id}
                          className="cursor-pointer flex items-center text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          {deletingId === service.id ? "Deleting…" : "Delete Service"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-24 text-center text-muted-foreground"
                >
                  No services found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing{" "}
          <span className="font-medium">
            {filteredData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}
          </span>{" "}
          to{" "}
          <span className="font-medium">
            {Math.min(currentPage * itemsPerPage, filteredData.length)}
          </span>{" "}
          of <span className="font-medium">{filteredData.length}</span> results
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>

      <AddEditServiceModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        service={selectedService}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}

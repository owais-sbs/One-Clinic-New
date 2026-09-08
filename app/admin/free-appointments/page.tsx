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
import { Badge } from "@/components/ui/badge";
import {
  Search,
  RefreshCw,
  Check,
  Clock,
  Loader2,
  CalendarPlus,
} from "lucide-react";
import { BookAppointmentModal } from "@/components/admin/book-appointment-modal";

interface FreeAppointment {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  age: number | null;
  gender: string | null;
  address: string | null;
  consultation_reason: string | null;
  status: string;
  created_at: string;
}

interface Customer {
  id?: number;
  name: string;
  mobile: string;
  email: string;
}

export default function FreeAppointmentsPage() {
  const [search, setSearch] = useState("");
  const [data, setData] = useState<FreeAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<FreeAppointment | null>(null);
  const itemsPerPage = 15;

  useEffect(() => {
    fetchFreeAppointments();
  }, []);

  const fetchFreeAppointments = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/free-appointment/getall');
      const result = await response.json();
      
      if (result.success) {
        setData(result.data);
      } else {
        console.error('Failed to fetch free appointments:', result.error);
      }
    } catch (error) {
      console.error('Error fetching free appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter(
    (item) =>
      (item.first_name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (item.last_name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (item.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (item.phone ?? "").includes(search)
  );

  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    if (status === 'pending') {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    } else if (status === 'completed') {
      return <Badge className="bg-green-100 text-green-800"><Check className="w-3 h-3 mr-1" />Completed</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  const handleCreateBooking = (appointment: FreeAppointment) => {
    setSelectedAppointment(appointment);
    setShowBookingModal(true);
  };

  const handleBookingSuccess = async (keepOpen?: boolean) => {
    if (!selectedAppointment) return;

    try {
      const response = await fetch('/api/free-appointment/update-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: selectedAppointment.id,
          status: 'completed',
        }),
      });

      const result = await response.json();

      if (result.success) {
        await fetchFreeAppointments();
      } else {
        console.error('Failed to update status:', result.error);
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }

    if (!keepOpen) {
      setShowBookingModal(false);
      setSelectedAppointment(null);
    }
  };

  const customer: Customer | null = selectedAppointment ? {
    name: `${selectedAppointment.first_name} ${selectedAppointment.last_name}`,
    mobile: selectedAppointment.phone,
    email: selectedAppointment.email,
  } : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Free Appointments
        </h2>
        <p className="text-muted-foreground mt-2">
          View and manage free consultation requests from customers.
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-8 bg-white"
            />
          </div>
          <Button
            onClick={fetchFreeAppointments}
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <div className="rounded-md border bg-white shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead className="font-semibold">Name</TableHead>
                <TableHead className="font-semibold">Contact</TableHead>
                <TableHead className="font-semibold">Age / Gender</TableHead>
                <TableHead className="font-semibold w-[300px]">Consultation Reason</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold">Requested On</TableHead>
                <TableHead className="font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No free appointment requests found.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((appointment) => (
                  <TableRow key={appointment.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      {appointment.first_name} {appointment.last_name}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="text-sm">{appointment.email}</div>
                        <div className="text-sm text-muted-foreground">{appointment.phone}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {appointment.age ? `${appointment.age} years` : '-'}
                        {appointment.age && appointment.gender && ' / '}
                        {appointment.gender ? appointment.gender : ''}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[300px]">
                      <div className="text-sm text-muted-foreground truncate">
                        {appointment.consultation_reason || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(appointment.status)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(appointment.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      {appointment.status === 'pending' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCreateBooking(appointment)}
                          className="gap-1 text-teal-600 border-teal-600 hover:bg-teal-50"
                        >
                          <CalendarPlus className="w-3 h-3" />
                          Create Booking
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length} entries
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setCurrentPage(page)}
                    className="w-8 h-8 p-0"
                  >
                    {page}
                  </Button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <BookAppointmentModal
        open={showBookingModal}
        onOpenChange={setShowBookingModal}
        customer={customer}
        onSuccess={handleBookingSuccess}
      />
    </div>
  );
}

"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SharedBookingsTable } from "@/components/bookings/bookings-table";

function BookingsContent() {
  const searchParams = useSearchParams();
  const fromParam = searchParams.get("from") ?? "";
  const toParam = searchParams.get("to") ?? "";
  const statusParam = searchParams.get("status") ?? "";

  const isToday = !!fromParam && fromParam === toParam;
  const isStatusFiltered = !!statusParam && !isToday;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Bookings
        </h2>
        <p className="text-muted-foreground mt-2">
          {isToday
            ? `Showing today's appointments (${fromParam})`
            : isStatusFiltered
            ? `Filtered by status: ${statusParam}`
            : "Review and manage all bookings across doctors and patients."}
        </p>
      </div>

      <SharedBookingsTable
        mode="admin"
        initialDateFrom={fromParam}
        initialDateTo={toParam}
        initialStatusFilter={statusParam}
      />
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense>
      <BookingsContent />
    </Suspense>
  );
}

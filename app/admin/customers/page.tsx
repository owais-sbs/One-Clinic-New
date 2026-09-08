import { CustomerTable } from "@/components/admin/customer-table";

export default function CustomersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Patients
        </h2>
        <p className="text-muted-foreground mt-2">
          Manage patient profiles, view history, and handle reschedules.
        </p>
      </div>

      <div className="mt-2">
        <CustomerTable />
      </div>
    </div>
  );
}

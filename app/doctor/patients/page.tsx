import { DoctorPatientsTable } from "@/components/doctor/patients-table";

export default function DoctorPatientsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-text-primary">
          Patient Directory
        </h2>
        <p className="text-muted-foreground mt-2">
          View and manage the profiles of all patients under your care.
        </p>
      </div>

      <DoctorPatientsTable />
    </div>
  );
}

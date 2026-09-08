"use client";

import { useState } from "react";
import { DoctorTable } from "@/components/admin/doctor-table";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { AddEditDoctorModal } from "@/components/admin/add-edit-doctor-modal";

export default function DoctorsPage() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-text-primary">
            Doctors
          </h2>
          <p className="text-muted-foreground mt-2">
            Manage hospital staff, specializations, and working schedules.
          </p>
        </div>
        <Button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Doctor
        </Button>
      </div>

      <div className="mt-2">
        <DoctorTable />
      </div>

      <AddEditDoctorModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { ServiceTable } from "@/components/admin/service-table";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { AddEditServiceModal } from "@/components/admin/add-edit-service-modal";

export default function ServicesPage() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleModalSuccess = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-text-primary">
            Services Master
          </h2>
          <p className="text-muted-foreground mt-2">
            Manage hospital services, pricing, and categorizations.
          </p>
        </div>
        <Button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Service
        </Button>
      </div>

      <div className="mt-2">
        <ServiceTable key={refreshKey} />
      </div>

      <AddEditServiceModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}

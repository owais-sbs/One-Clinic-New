"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useState, useEffect } from "react";
import {
  FREE_CONSULTATION_SERVICE_NAME,
  isFreeConsultationServiceName,
} from "@/lib/free-consultation-service";
import { useNotification } from "@/lib/notification-context";

interface AddEditServiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service?: any;
  onSuccess?: () => void;
}

export function AddEditServiceModal({
  open,
  onOpenChange,
  service,
  onSuccess,
}: AddEditServiceModalProps) {
  const { warning, error: notifyError, success: notifySuccess } = useNotification();
  const isEditing = !!service;
  const isEditingFreeConsultation = isEditing && isFreeConsultationServiceName(service?.service_name || "");
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    service_name: "",
    description: "",
    price: "",
    usd_price: "",
    status: true,
  });

  useEffect(() => {
    if (service) {
      const isFreeService = isFreeConsultationServiceName(service.service_name || "");
      setFormData({
        service_name: isFreeService ? FREE_CONSULTATION_SERVICE_NAME : service.service_name || "",
        description: service.description || "",
        price: isFreeService ? "0" : service.price?.toString() || "",
        usd_price: isFreeService ? "0" : service.usd_price?.toString() || "",
        status: isFreeService ? true : service.status ?? true,
      });
    } else {
      setFormData({
        service_name: "",
        description: "",
        price: "",
        usd_price: "",
        status: true,
      });
    }
  }, [service, open]);

  const handleSubmit = async () => {
    // Validate required fields
    if (!formData.service_name.trim()) {
      warning("Please enter a service name");
      return;
    }
    if (!formData.description.trim()) {
      warning("Please enter a description");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...(service?.id && { id: service.id }),
        service_name: formData.service_name,
        description: formData.description,
        price: formData.price ? parseFloat(formData.price) : null,
        usd_price: formData.usd_price ? parseFloat(formData.usd_price) : null,
        status: formData.status,
      };

      console.log("Sending payload:", payload);

      const response = await fetch("/api/service/addorupdate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      console.log("API response:", result);

      if (result.success) {
        onOpenChange(false);
        onSuccess?.();
      } else {
        notifyError(result.error || result.message || "Failed to save service");
      }
    } catch (err) {
      console.error("Error saving service:", err);
      notifyError("An error occurred while saving the service");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Service" : "Add New Service"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the details of the service below."
              : "Fill in the details to add a new service to the catalog."}
            {isEditingFreeConsultation ? " Free Consultation is mandatory and always active." : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name" className="font-medium">
              Service Name
            </Label>
            <Input
              id="name"
              value={formData.service_name}
              onChange={(e) =>
                setFormData({ ...formData, service_name: e.target.value })
              }
              placeholder="e.g. Full Body Checkup"
              disabled={isEditingFreeConsultation}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description" className="font-medium">
              Description
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Service description"
              rows={3}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="price" className="font-medium">
              Base Price INR
            </Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              value={formData.price}
              onChange={(e) =>
                setFormData({ ...formData, price: e.target.value })
              }
              placeholder="Leave empty"
              disabled={isEditingFreeConsultation}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="usd_price" className="font-medium">
              Base Price USD
            </Label>
            <Input
              id="usd_price"
              type="number"
              step="0.01"
              min="0"
              value={formData.usd_price}
              onChange={(e) =>
                setFormData({ ...formData, usd_price: e.target.value })
              }
              placeholder="Leave empty"
              disabled={isEditingFreeConsultation}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="status" className="font-medium">
              Status
            </Label>
            <Select
              value={formData.status ? "Active" : "Inactive"}
              onValueChange={(value) =>
                setFormData({ ...formData, status: value === "Active" })
              }
              disabled={isEditingFreeConsultation}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={loading}
            className="shadow-sm"
          >
            {loading ? "Saving..." : "Save Service"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

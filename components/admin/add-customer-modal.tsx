"use client";

import { useState, useEffect } from "react";
import { useNotification } from "@/lib/notification-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CountryPhoneInput } from "@/components/ui/country-phone-input";

interface AddCustomerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (customer: CustomerFormData) => void;
  /** When provided, the modal operates in edit mode */
  editCustomer?: {
    id: number;
    name: string;
    mobile: string;
    email: string;
    age?: number;
    gender?: string;
    address?: string;
    prefix?: string;
    case_about?: string;
  };
}

export interface CustomerFormData {
  name: string;
  mobile: string;
  email: string; // optional; empty allowed
  age: number;
  gender: string;
  address: string;
  prefix?: string;
  case_about?: string;
}

export function AddCustomerModal({
  open,
  onOpenChange,
  onSubmit,
  editCustomer,
}: AddCustomerModalProps) {
  const isEditMode = !!editCustomer;
  const { error: notifyError } = useNotification();

  // Parse dial code and local number from a full mobile string like "+919100383375"
  const parseMobile = (full: string) => {
    if (!full) return { dialCode: "+91", local: "" };
    const match = full.match(/^(\+\d{1,4})(\d+)$/);
    if (match) return { dialCode: match[1], local: match[2] };
    return { dialCode: "+91", local: full };
  };

  const initialMobile = parseMobile(editCustomer?.mobile ?? "");

  const [formData, setFormData] = useState<CustomerFormData>({
    name: editCustomer?.name ?? "",
    mobile: initialMobile.local,
    email: editCustomer?.email ?? "",
    age: editCustomer?.age ?? 0,
    gender: editCustomer?.gender ?? "",
    address: editCustomer?.address ?? "",
    prefix: editCustomer?.prefix ?? "",
    case_about: editCustomer?.case_about ?? "",
  });
  const [mobileDialCode, setMobileDialCode] = useState(initialMobile.dialCode);

  const [errors, setErrors] = useState<Partial<Record<keyof CustomerFormData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Re-populate form when switching between add/edit or different patients
  useEffect(() => {
    if (open) {
      const parsed = parseMobile(editCustomer?.mobile ?? "");
      setFormData({
        name: editCustomer?.name ?? "",
        mobile: parsed.local,
        email: editCustomer?.email ?? "",
        age: editCustomer?.age ?? 0,
        gender: editCustomer?.gender ?? "",
        address: editCustomer?.address ?? "",
        prefix: editCustomer?.prefix ?? "",
        case_about: editCustomer?.case_about ?? "",
      });
      setMobileDialCode(parsed.dialCode);
      setErrors({});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editCustomer?.id]);

  const validateForm = () => {
    const newErrors: Partial<Record<keyof CustomerFormData, string>> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    } else if (formData.name.length > 200) {
      newErrors.name = "Name must be less than 200 characters";
    }

    if (!formData.mobile.trim()) {
      newErrors.mobile = "Phone number is required";
    } else if (formData.mobile.length > 20) {
      newErrors.mobile = "Phone number must be less than 20 characters";
    }

    if (formData.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        newErrors.email = "Invalid email format";
      } else if (formData.email.length > 200) {
        newErrors.email = "Email must be less than 200 characters";
      }
    }

    if (!formData.age || formData.age <= 0) {
      newErrors.age = "Valid age is required";
    } else if (formData.age > 150) {
      newErrors.age = "Age must be less than 150";
    }

    if (!formData.gender) {
      newErrors.gender = "Gender is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      setIsSubmitting(true);
      
      try {
        const payload = {
          ...formData,
          email: formData.email.trim(),
          mobile: `${mobileDialCode}${formData.mobile}`,
          ...(isEditMode ? { id: editCustomer!.id } : {}),
        };

        const response = await fetch('/api/customer/addorupdate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const result = await response.json();

        if (!response.ok) {
          console.error('API Error Response:', result);
          throw new Error(result.details || result.error || (isEditMode ? 'Failed to update patient' : 'Failed to add customer'));
        }

        onSubmit(result.data);
        if (!isEditMode) handleReset();
        onOpenChange(false);
      } catch (err: any) {
        console.error('Error saving patient:', err);
        const errorMessage = err.message || (isEditMode ? 'Failed to update patient.' : 'Failed to add customer.') + ' Please try again.';
        notifyError(errorMessage);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleReset = () => {
    setFormData({
      name: "",
      mobile: "",
      email: "",
      age: 0,
      gender: "",
      address: "",
      prefix: "",
      case_about: "",
    });
    setMobileDialCode("+91");
    setErrors({});
  };

  const handleCancel = () => {
    handleReset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Edit Patient" : "Add New Patient"}</DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Update the patient details below."
              : "Fill in the patient details below. All fields marked with * are required."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          {/* Prefix and Name Row */}
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2 col-span-1 text-left">
              <Label htmlFor="prefix">Prefix</Label>
              <Select
                value={formData.prefix || ""}
                onValueChange={(value) => setFormData({ ...formData, prefix: value })}
              >
                <SelectTrigger id="prefix" className="bg-white">
                  <SelectValue placeholder="Prefix" />
                </SelectTrigger>
                <SelectContent className="z-50">
                  <SelectItem value="Mr">Mr</SelectItem>
                  <SelectItem value="Ms">Ms</SelectItem>
                  <SelectItem value="Mrs">Mrs</SelectItem>
                  <SelectItem value="Miss">Miss</SelectItem>
                  <SelectItem value="Master">Master</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 col-span-3 text-left">
              <Label htmlFor="name">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter full name"
                maxLength={200}
                className={errors.name ? "border-red-500 bg-white" : "bg-white"}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name}</p>
              )}
            </div>
          </div>

          {/* Mobile */}
          <div className="space-y-2">
            <Label htmlFor="mobile">
              Phone Number <span className="text-red-500">*</span>
            </Label>
            <CountryPhoneInput
              countryDial={mobileDialCode}
              phoneNumber={formData.mobile}
              onCountryDialChange={setMobileDialCode}
              onPhoneNumberChange={(value) => setFormData({ ...formData, mobile: value })}
              placeholder="Enter phone number"
              className={errors.mobile ? "border-red-500 rounded-md p-1" : ""}
            />
            {errors.mobile && (
              <p className="text-sm text-red-500">{errors.mobile}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">
              Email Address <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@example.com"
              maxLength={200}
              className={errors.email ? "border-red-500" : ""}
            />
            {errors.email && (
              <p className="text-sm text-red-500">{errors.email}</p>
            )}
          </div>

          {/* Age and Gender Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Age */}
            <div className="space-y-2">
              <Label htmlFor="age">
                Age <span className="text-red-500">*</span>
              </Label>
              <Input
                id="age"
                type="number"
                value={formData.age || ""}
                onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || 0 })}
                placeholder="Enter age"
                min={0}
                max={150}
                className={errors.age ? "border-red-500" : ""}
              />
              {errors.age && (
                <p className="text-sm text-red-500">{errors.age}</p>
              )}
            </div>

            {/* Gender */}
            <div className="space-y-2">
              <Label htmlFor="gender">
                Gender <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.gender}
                onValueChange={(value) => setFormData({ ...formData, gender: value })}
              >
                <SelectTrigger className={errors.gender ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.gender && (
                <p className="text-sm text-red-500">{errors.gender}</p>
              )}
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="address">Address (Optional)</Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Enter address"
              className="min-h-[100px] resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-teal-500 hover:bg-teal-600"
              disabled={isSubmitting}
            >
              {isSubmitting ? (isEditMode ? 'Saving...' : 'Adding...') : (isEditMode ? 'Save Changes' : 'Add Patient')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

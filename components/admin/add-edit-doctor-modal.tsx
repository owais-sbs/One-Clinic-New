"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { Eye, EyeOff, ImageIcon } from "lucide-react";
import { isFreeConsultationServiceName } from "@/lib/free-consultation-service";
import { useNotification } from "@/lib/notification-context";
import { ProfilePhotoCropPanel } from "@/components/admin/profile-photo-crop-panel";

interface AddEditDoctorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doctor?: any;
  onSuccess?: () => void;
}

interface Service {
  id: number;
  service_name: string;
}

interface DoctorServiceInput {
  service_id: string;
  fee: string;
  fee_usd: string;
}

export function AddEditDoctorModal({
  open,
  onOpenChange,
  doctor,
  onSuccess,
}: AddEditDoctorModalProps) {
  const router = useRouter();
  const { warning, error: notifyError, success: notifySuccess } = useNotification();
  const isEditing = !!doctor;

  const [formData, setFormData] = useState({
    doctor_name: "",
    email: "",
    mobile: "",
    specialization: "",
    status: "Inactive",
    password: "",
    confirm_password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [doctorServices, setDoctorServices] = useState<DoctorServiceInput[]>([
    { service_id: "", fee: "", fee_usd: "" },
  ]);

  const [services, setServices] = useState<Service[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isUploadingSignature, setIsUploadingSignature] = useState(false);
  const [isUploadingProfilePhoto, setIsUploadingProfilePhoto] = useState(false);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [pendingProfilePhotoFile, setPendingProfilePhotoFile] = useState<File | null>(null);
  const [pendingSignatureFile, setPendingSignatureFile] = useState<File | null>(null);
  /** Temporary object URL for the image being cropped (before upload). */
  const [profileCropSrc, setProfileCropSrc] = useState<string | null>(null);

  // Load services on mount
  useEffect(() => {
    if (open) {
      fetchServices();
    }
  }, [open]);

  // Populate form when editing
  useEffect(() => {
    if (doctor) {
      setFormData({
        doctor_name: doctor.doctor_name || "",
        email: doctor.email || "",
        mobile: doctor?.mobile || doctor?.doctor?.mobile || "",
        specialization: doctor.specialization || "",
        status:
          doctor.status === true || doctor.status === "Active"
            ? "Active"
            : doctor.status === "On Leave"
              ? "On Leave"
              : "Inactive",
        password: "", // Don't pre-fill password for security
        confirm_password: "",
      });
      console.log("DOCTOR DATA:", doctor);
      const mappedServices = Array.isArray(doctor.services) && doctor.services.length > 0
        ? doctor.services.map((s: any) => ({
            service_id: String(s.service_id),
            fee: String(s.fee ?? ""),
            fee_usd: String(s.fee_usd ?? ""),
          }))
        : [{ service_id: doctor.service_id?.toString() || "", fee: "", fee_usd: "" }];
      setDoctorServices(mappedServices);
      setProfilePhotoUrl(doctor.profile_photo || null);
      setSignatureUrl(doctor.signature_path || null);
      setPendingProfilePhotoFile(null);
      setPendingSignatureFile(null);
      setProfileCropSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } else {
      resetForm();
      setProfilePhotoUrl(null);
      setSignatureUrl(null);
      setPendingProfilePhotoFile(null);
      setPendingSignatureFile(null);
      setProfileCropSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [doctor, open]);

  const fetchServices = async () => {
    setIsLoadingServices(true);
    try {
      const response = await fetch("/api/services/list");
      const result = await response.json();

      if (result.success) {
        setServices(result.data);
      } else {
        console.error("Failed to fetch services:", result.error);
      }
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setIsLoadingServices(false);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.doctor_name.trim()) {
      newErrors.doctor_name = "Doctor name is required";
    }
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }
    if (!formData.mobile.trim()) {
      newErrors.mobile = "Mobile number is required";
    } else if (!/^\+?[\d\s\-()]{7,15}$/.test(formData.mobile.trim())) {
      newErrors.mobile = "Invalid mobile number";
    }
    if (!formData.specialization.trim()) {
      newErrors.specialization = "Specialization is required";
    }
    if (doctorServices.length === 0 || doctorServices.some((s) => !s.service_id)) {
      newErrors.service_id = "At least one service is required";
    }
    if (doctorServices.some((s) => s.fee === "" || Number(s.fee) < 0)) {
      newErrors.service_fee = "Each selected service requires a valid INR fee";
    }
    if (doctorServices.some((s) => s.fee_usd === "" || Number(s.fee_usd) < 0)) {
      newErrors.service_fee_usd = "Each selected service requires a valid USD fee";
    }
    // Status validation - check for empty string, not falsy value
    if (
      formData.status === "" ||
      formData.status === undefined ||
      formData.status === null
    ) {
      newErrors.status = "Status is required";
    }
    if (!isEditing && !formData.password.trim()) {
      newErrors.password = "Password is required for new doctors";
    }
    if (!isEditing && formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    if (formData.password && formData.password !== formData.confirm_password) {
      newErrors.confirm_password = "Passwords do not match";
    }
    if (!pendingSignatureFile && !signatureUrl) {
      newErrors.signature = "Digital signature is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const ensureZoomHost = async (email: string, doctorName: string) => {
    const res = await fetch(`/api/zoom/users/ensure`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, full_name: doctorName }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) return { ok: false, created: false, error: data?.error };
    return { ok: true, created: !!data.created, error: data?.error };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (profileCropSrc) {
      warning("Apply or cancel the profile photo crop before saving.");
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Ensure doctor can be Zoom host by auto-registering them in Zoom (by email).
      // Our Zoom meeting creation uses the doctor's email to pick the Zoom user id.
      const ensureZoom = await ensureZoomHost(formData.email, formData.doctor_name);
      if (!ensureZoom.ok) {
        setErrors((prev) => ({
          ...prev,
          zoom_host:
            ensureZoom.error ||
            "Failed to register this doctor as a Zoom user. Make sure your Zoom app has user:write:admin scopes and the account supports user creation.",
        }));
        warning("Zoom host setup failed. Save is blocked.");
        return;
      }

      // Create/update doctor. New doctor creation also creates auth account in backend.
      const doctorPayload = {
        ...(doctor?.id && { id: doctor.id }),
        doctor_name: formData.doctor_name,
        email: formData.email,
        mobile: formData.mobile,
        specialization: formData.specialization,
        qualification: null,
        experience_years: null,
        service_id: parseInt(doctorServices[0].service_id),
        doctor_services: doctorServices.map((s) => {
          const selectedService = services.find((item) => String(item.id) === s.service_id);
          const isFreeConsultation = Boolean(
            selectedService &&
              isFreeConsultationServiceName(selectedService.service_name || "")
          );
          return {
            service_id: parseInt(s.service_id),
            fee: isFreeConsultation ? 0 : parseFloat(s.fee || "0"),
            fee_usd: isFreeConsultation ? 0 : parseFloat(s.fee_usd || "0"),
          };
        }),
        profile_photo: profilePhotoUrl || null,
        status: formData.status === "Active" ? true : false,
        ...(!isEditing && formData.password
          ? { password: formData.password }
          : {}),
      };

      const doctorResponse = await fetch("/api/doctor/addorupdate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(doctorPayload),
      });

      const doctorResult = await doctorResponse.json();

      if (!doctorResponse.ok) {
        throw new Error(
          doctorResult.details || doctorResult.error || "Failed to save doctor",
        );
      }

      // Determine saved doctor id from response (handles both create and update shapes)
      let savedDoctorId: number | undefined = doctor?.id;
      const resultData = doctorResult.data;
      if (!savedDoctorId && resultData) {
        savedDoctorId = resultData.doctor?.id ?? resultData.id;
      }

      if (savedDoctorId && pendingProfilePhotoFile) {
        try {
          await uploadProfilePhotoForDoctor(savedDoctorId, pendingProfilePhotoFile);
        } catch (photoError: any) {
          console.error("Error uploading profile photo after save:", photoError);
          warning(
            photoError?.message ||
              "Doctor saved, but failed to upload profile photo. You can try uploading it again from edit.",
          );
        }
      }

      if (savedDoctorId && pendingSignatureFile) {
        try {
          await uploadSignatureForDoctor(savedDoctorId, pendingSignatureFile);
        } catch (sigError: any) {
          console.error("Error uploading signature after save:", sigError);
          warning(
            sigError?.message ||
              "Doctor saved, but failed to upload signature. You can try uploading it again from edit.",
          );
        }
      }

      notifySuccess(
        doctorResult.message ||
          (isEditing
            ? "Doctor updated successfully!"
            : "Doctor and account created successfully!"),
      );

      onSuccess?.();
      resetForm();
      onOpenChange(false);
      
      if (!isEditing && savedDoctorId) {
        router.push(`/admin/doctors/${savedDoctorId}/schedule`);
      }
    } catch (err: any) {
      console.error("Error saving doctor:", err);
      notifyError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      doctor_name: "",
      email: "",
      mobile: "",
      specialization: "",
      status: "Inactive",
      password: "",
      confirm_password: "",
    });
    setErrors({});
    setDoctorServices([{ service_id: "", fee: "", fee_usd: "" }]);
    setProfilePhotoUrl(null);
    setSignatureUrl(null);
    setPendingProfilePhotoFile(null);
    setPendingSignatureFile(null);
    setProfileCropSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const updateDoctorService = (index: number, key: keyof DoctorServiceInput, value: string) => {
    setDoctorServices((prev) =>
      prev.map((row, rowIndex) => {
        if (rowIndex !== index) {
          return row;
        }
        if (key === "service_id") {
          const selectedService = services.find((service) => String(service.id) === value);
          if (selectedService && isFreeConsultationServiceName(selectedService.service_name || "")) {
            return { ...row, service_id: value, fee: "0", fee_usd: "0" };
          }
        }
        return { ...row, [key]: value };
      })
    );
  };

  const addDoctorService = () => {
    setDoctorServices((prev) => [...prev, { service_id: "", fee: "", fee_usd: "" }]);
  };

  const removeDoctorService = (index: number) => {
    setDoctorServices((prev) => {
      const next = prev.filter((_, rowIndex) => rowIndex !== index);
      return next.length > 0 ? next : [{ service_id: "", fee: "", fee_usd: "" }];
    });
  };
  const handleProfilePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setProfileCropSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return previewUrl;
    });
    setPendingProfilePhotoFile(null);
  };

  const handleProfileCropCancel = () => {
    setProfileCropSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleProfileCropComplete = (file: File) => {
    setProfileCropSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setProfilePhotoUrl((prevUrl) => {
      if (prevUrl?.startsWith("blob:")) URL.revokeObjectURL(prevUrl);
      return URL.createObjectURL(file);
    });
    setPendingProfilePhotoFile(file);
  };

  const handleSignatureChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPendingSignatureFile(file);
    const previewUrl = URL.createObjectURL(file);
    setSignatureUrl(previewUrl);
  };

  const uploadSignatureForDoctor = async (doctorId: number, file: File) => {
    setIsUploadingSignature(true);
    try {
      const form = new FormData();
      form.append("doctor_id", String(doctorId));
      form.append("file", file);

      const response = await fetch("/api/doctor/upload-signature", {
        method: "POST",
        body: form,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to upload signature");
      }

      setSignatureUrl(result.url);
      return result.url as string;
    } finally {
      setIsUploadingSignature(false);
      setPendingSignatureFile(null);
    }
  };

  const uploadProfilePhotoForDoctor = async (doctorId: number, file: File) => {
    setIsUploadingProfilePhoto(true);
    try {
      const form = new FormData();
      form.append("doctor_id", String(doctorId));
      form.append("file", file);

      const response = await fetch("/api/doctor/upload-profile-photo", {
        method: "POST",
        body: form,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to upload profile photo");
      }

      setProfilePhotoUrl(result.url);
      return result.url as string;
    } finally {
      setIsUploadingProfilePhoto(false);
      setPendingProfilePhotoFile(null);
    }
  };

  const handleCancel = () => {
    setProfileCropSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[760px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Doctor" : "Add New Doctor"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the doctor's profile information below."
              : "Fill in the details to add a new doctor to the system."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-5 py-3">
          {/* Full Name */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label
              htmlFor="doctor_name"
              className="text-right font-medium pt-2.5 text-sm"
            >
              Full Name
            </Label>
            <div className="col-span-3">
              <Input
                id="doctor_name"
                value={formData.doctor_name}
                onChange={(e) =>
                  setFormData({ ...formData, doctor_name: e.target.value })
                }
                placeholder="e.g. Dr. Jane Smith"
                className={errors.doctor_name ? "border-red-500" : ""}
              />
              {errors.doctor_name && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.doctor_name}
                </p>
              )}
            </div>
          </div>

          {/* Email */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label
              htmlFor="email"
              className="text-right font-medium pt-2.5 text-sm"
            >
              Email
            </Label>
            <div className="col-span-3">
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="e.g. doctor@oneclinic.com"
                className={errors.email ? "border-red-500" : ""}
              />
              {errors.email && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.email}
                </p>
              )}
              {errors.zoom_host && (
                <p className="text-sm text-red-500 mt-1">{errors.zoom_host}</p>
              )}
            </div>
          </div>

          {/* Mobile */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="mobile" className="text-right font-medium pt-2.5 text-sm">
              Mobile <span className="text-red-500">*</span>
            </Label>
            <div className="col-span-3">
              <Input
                id="mobile"
                type="tel"
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                placeholder="e.g. +92 300 1234567"
                className={errors.mobile ? "border-red-500" : ""}
              />
              {errors.mobile && (
                <p className="text-sm text-red-500 mt-1">{errors.mobile}</p>
              )}
            </div>
          </div>

          {/* Password */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="password" className="text-right font-medium pt-2.5 text-sm">              Password
            </Label>
            <div className="col-span-3">
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder={
                    isEditing
                      ? "Leave blank to keep current password"
                      : "Minimum 6 characters"
                  }
                  className={`pr-10 ${errors.password ? "border-red-500" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-red-500 mt-1">{errors.password}</p>
              )}
              {isEditing && (
                <p className="text-xs text-muted-foreground mt-1">
                  Login uses this doctor&apos;s email and password.
                </p>
              )}
            </div>
          </div>

          {/* Confirm Password */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label
              htmlFor="confirm_password"
              className="text-right font-medium pt-2.5 text-sm"
            >
              Confirm Password
            </Label>
            <div className="col-span-3">
              <div className="relative">
                <Input
                  id="confirm_password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirm_password}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      confirm_password: e.target.value,
                    })
                  }
                  placeholder="Repeat password"
                  className={`pr-10 ${
                    errors.confirm_password ? "border-red-500" : ""
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirm_password && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.confirm_password}
                </p>
              )}
            </div>
          </div>

          {/* Specialization */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label
              htmlFor="specialization"
              className="text-right font-medium pt-2.5 text-sm"
            >
              Specialization
            </Label>
            <div className="col-span-3">
              <Input
                id="specialization"
                value={formData.specialization}
                onChange={(e) =>
                  setFormData({ ...formData, specialization: e.target.value })
                }
                placeholder="e.g. Pediatrics"
                className={errors.specialization ? "border-red-500" : ""}
              />
              {errors.specialization && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.specialization}
                </p>
              )}
            </div>
          </div>

          {/* Services + Doctor Fees */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label
              htmlFor="service_id"
              className="text-right font-medium pt-2.5 text-sm"
            >
              Services
            </Label>
            <div className="col-span-3 space-y-3">
              <div className="hidden sm:grid grid-cols-12 gap-2 px-1 text-xs font-medium text-muted-foreground">
                <div className="col-span-6">Service</div>
                <div className="col-span-2">Fee INR</div>
                <div className="col-span-2">Fee USD</div>
                <div className="col-span-2 text-right">Action</div>
              </div>

              {doctorServices.map((row, index) => {
                const selectedService = services.find((service) => String(service.id) === row.service_id);
                const isFreeConsultationRow = Boolean(
                  selectedService &&
                    isFreeConsultationServiceName(selectedService.service_name || "")
                );

                return (
                <div key={index} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-md border bg-muted/20 p-2.5">
                  <div className="sm:col-span-6">
                    <Label className="sm:hidden text-xs text-muted-foreground mb-1 block">Service</Label>
                    <Select
                      value={row.service_id}
                      onValueChange={(value) => updateDoctorService(index, "service_id", value)}
                      disabled={isLoadingServices}
                    >
                      <SelectTrigger className={errors.service_id ? "border-red-500" : ""}>
                        <SelectValue
                          placeholder={
                            isLoadingServices ? "Loading..." : "Select a service"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {services.map((service) => (
                          <SelectItem key={service.id} value={service.id.toString()}>
                            {service.service_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="sm:hidden text-xs text-muted-foreground mb-1 block">Fee INR</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={isFreeConsultationRow ? "Fixed: 0" : "Fee"}
                      value={row.fee}
                      onChange={(e) => updateDoctorService(index, "fee", e.target.value)}
                      className={errors.service_fee ? "border-red-500" : ""}
                      disabled={isFreeConsultationRow}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="sm:hidden text-xs text-muted-foreground mb-1 block">Fee USD</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={isFreeConsultationRow ? "Fixed: 0" : "USD"}
                      value={row.fee_usd}
                      onChange={(e) => updateDoctorService(index, "fee_usd", e.target.value)}
                      className={errors.service_fee_usd ? "border-red-500" : ""}
                      disabled={isFreeConsultationRow}
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    {doctorServices.length > 1 && (
                      <Button type="button" variant="outline" size="sm" className="h-9 px-2 text-xs" onClick={() => removeDoctorService(index)}>
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              )})}
              <Button
                type="button"
                variant="default"
                size="sm"
                className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white"
                onClick={addDoctorService}
              >
                Add Service
              </Button>
              {errors.service_id && (
                <p className="text-sm text-red-500">{errors.service_id}</p>
              )}
              {errors.service_fee && (
                <p className="text-sm text-red-500">{errors.service_fee}</p>
              )}
              {errors.service_fee_usd && (
                <p className="text-sm text-red-500">{errors.service_fee_usd}</p>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="status" className="text-right font-medium pt-2.5 text-sm">
              Status
            </Label>
            <div className="col-span-3">
              <Select
                value={formData.status}
                onValueChange={(value) =>
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger
                  className={errors.status ? "border-red-500" : ""}
                >
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                  {/* <SelectItem value="On Leave">On Leave</SelectItem> */}
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-sm text-red-500 mt-1">{errors.status}</p>
              )}
            </div>
          </div>

          {/* Profile Photo */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label className="text-right font-medium pt-2.5 text-sm">
              Profile Photo
            </Label>
            <div className="col-span-3 space-y-3">
              {profileCropSrc ? (
                <ProfilePhotoCropPanel
                  imageSrc={profileCropSrc}
                  onCancel={handleProfileCropCancel}
                  onCropped={handleProfileCropComplete}
                />
              ) : (
                <>
                  {profilePhotoUrl ? (
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-14 rounded-full border bg-muted overflow-hidden flex items-center justify-center shrink-0">
                        <img
                          src={profilePhotoUrl}
                          alt="Doctor profile"
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                      <span className="text-xs text-gray-500">
                        Shown on the public booking page and doctor panels. Choose a
                        new file to reposition the crop.
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No profile photo uploaded yet.
                    </p>
                  )}
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-sm cursor-pointer rounded-md border px-3 py-2 bg-white hover:bg-gray-50">
                      <ImageIcon className="h-4 w-4 text-gray-500" />
                      <span>
                        {isUploadingProfilePhoto
                          ? "Uploading..."
                          : profilePhotoUrl
                            ? "Replace photo"
                            : "Upload Profile Photo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleProfilePhotoChange}
                        onClick={(e) => {
                          (e.target as HTMLInputElement).value = "";
                        }}
                      />
                    </label>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Digital Signature */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label className="text-right font-medium pt-2.5 text-sm">
              Digital Signature <span className="text-red-500">*</span>
            </Label>
            <div className="col-span-3 space-y-2">
              {signatureUrl ? (
                <div className="flex items-center gap-3">
                  <img
                    src={signatureUrl}
                    alt="Doctor signature"
                    className="h-12 border rounded bg-white object-contain px-2 py-1"
                  />
                  <span className="text-xs text-gray-500">
                    This signature will be added to prescriptions.
                  </span>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No signature uploaded yet. Upload a clear PNG image with a transparent background.
                </p>
              )}
              <div className="flex items-center gap-3">
                <label className={`inline-flex items-center gap-2 text-sm cursor-pointer rounded-md border px-3 py-2 bg-white hover:bg-gray-50 ${errors.signature ? "border-red-500" : ""}`}>
                  <ImageIcon className="h-4 w-4 text-gray-500" />
                  <span>{isUploadingSignature ? "Uploading..." : "Upload Signature"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleSignatureChange}
                    disabled={isUploadingSignature}
                    onClick={(e) => { (e.target as HTMLInputElement).value = ""; }}
                  />
                </label>
              </div>
              {errors.signature && (
                <p className="text-sm text-red-500">{errors.signature}</p>
              )}
            </div>
          </div>

          <DialogFooter className="gap-4">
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
              className="bg-teal-500 hover:bg-teal-600 shadow-sm"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save Doctor"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

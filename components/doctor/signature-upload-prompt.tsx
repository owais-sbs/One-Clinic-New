"use client";

import { useState } from "react";
import { ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

interface SignatureUploadPromptProps {
  onDismiss: () => void;
  onUploaded: () => void;
}

export function SignatureUploadPrompt({ onDismiss, onUploaded }: SignatureUploadPromptProps) {
  const { getDoctorId } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    const doctorId = getDoctorId();
    if (!doctorId) {
      setError("Doctor ID not found. Please re-login.");
      return;
    }

    setIsUploading(true);
    try {
      const form = new FormData();
      form.append("doctor_id", String(doctorId));
      form.append("file", selectedFile);

      const res = await fetch("/api/doctor/upload-signature", {
        method: "POST",
        body: form,
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Upload failed");

      onUploaded();
    } catch (err: any) {
      setError(err.message || "Failed to upload signature");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6 relative">
        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center mb-5">
          <div className="h-14 w-14 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-3">
            <ImageIcon className="h-7 w-7 text-teal-500" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900">Upload Your Digital Signature</h2>
          <p className="text-sm text-gray-500 mt-1">
            Your signature will be used on prescriptions. Upload a clear PNG with a transparent background.
          </p>
        </div>

        {previewUrl ? (
          <div className="flex justify-center mb-4">
            <img
              src={previewUrl}
              alt="Signature preview"
              className="h-20 border rounded bg-gray-50 object-contain px-3 py-2"
            />
          </div>
        ) : (
          <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center mb-4">
            <p className="text-sm text-gray-400">No signature selected</p>
          </div>
        )}

        {error && <p className="text-sm text-red-500 text-center mb-3">{error}</p>}

        <div className="flex flex-col gap-2">
          <label className="flex items-center justify-center gap-2 cursor-pointer rounded-lg border px-4 py-2.5 text-sm bg-white hover:bg-gray-50 font-medium">
            <ImageIcon className="h-4 w-4 text-gray-500" />
            {previewUrl ? "Change Signature" : "Select Signature Image"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          {selectedFile && (
            <Button
              onClick={handleUpload}
              disabled={isUploading}
              className="w-full bg-teal-500 hover:bg-teal-600 text-white"
            >
              {isUploading ? "Uploading..." : "Upload Signature"}
            </Button>
          )}

          <button
            onClick={onDismiss}
            className="text-sm text-gray-400 hover:text-gray-600 text-center py-1"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}

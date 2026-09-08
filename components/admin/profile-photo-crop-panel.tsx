"use client";

import { useState, useCallback, useEffect } from "react";
import Cropper, { Area } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { Button } from "@/components/ui/button";
import { getCroppedImageBlob } from "@/lib/crop-image";

type ProfilePhotoCropPanelProps = {
  imageSrc: string;
  onCancel: () => void;
  onCropped: (file: File) => void;
};

export function ProfilePhotoCropPanel({
  imageSrc,
  onCancel,
  onCropped,
}: ProfilePhotoCropPanelProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    setZoom(1);
    setCrop({ x: 0, y: 0 });
    setCroppedAreaPixels(null);
  }, [imageSrc]);

  const onCropComplete = useCallback((_area: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleApply = async () => {
    if (!croppedAreaPixels) return;
    setIsApplying(true);
    try {
      const blob = await getCroppedImageBlob(imageSrc, croppedAreaPixels);
      const file = new File([blob], "profile-photo.jpg", {
        type: "image/jpeg",
      });
      onCropped(file);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-4">
      <p className="text-sm text-muted-foreground">
        Drag to move and zoom so your face is centered in the circle. This is how
        the photo appears on the public booking page.
      </p>
      <div className="relative h-[min(52vw,280px)] w-full max-w-md mx-auto rounded-lg overflow-hidden bg-muted">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={1}
          cropShape="round"
          showGrid={false}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropComplete}
        />
      </div>
      <div className="space-y-1.5 max-w-md mx-auto">
        <label className="text-xs font-medium text-muted-foreground">
          Zoom
        </label>
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="w-full h-2 accent-teal-600"
        />
      </div>
      <div className="flex flex-wrap gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isApplying}>
          Cancel
        </Button>
        <Button
          type="button"
          className="bg-teal-600 hover:bg-teal-700"
          onClick={handleApply}
          disabled={!croppedAreaPixels || isApplying}
        >
          {isApplying ? "Applying…" : "Use this crop"}
        </Button>
      </div>
    </div>
  );
}

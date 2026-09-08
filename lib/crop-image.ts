import type { Area } from "react-easy-crop";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (err) => reject(err));
    image.src = src;
  });
}

/**
 * Crops an image to the selected pixel rect and returns a JPEG blob.
 * Downscales so the longest side is at most `maxSide` (keeps uploads small).
 */
export async function getCroppedImageBlob(
  imageSrc: string,
  pixelCrop: Area,
  maxSide = 512,
): Promise<Blob> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not get canvas context");
  }

  let outW = pixelCrop.width;
  let outH = pixelCrop.height;
  const maxDim = Math.max(outW, outH);
  if (maxDim > maxSide) {
    const scale = maxSide / maxDim;
    outW = Math.round(outW * scale);
    outH = Math.round(outH * scale);
  }

  canvas.width = outW;
  canvas.height = outH;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outW,
    outH,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to export image"));
      },
      "image/jpeg",
      0.92,
    );
  });
}

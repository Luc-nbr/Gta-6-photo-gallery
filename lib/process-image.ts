import { LARGE_WIDTH, THUMB_WIDTH } from "./photo";

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

export type ProcessedImage = {
  thumb: Blob;
  large: Blob;
  width: number;
  height: number;
  color: string;
};

function draw(source: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Deze browser kan de foto niet verwerken.");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return { canvas, context };
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

async function resize(source: ImageBitmap, maxWidth: number, quality: number) {
  const scale = Math.min(1, maxWidth / source.width);
  const { canvas } = draw(
    source,
    Math.round(source.width * scale),
    Math.max(1, Math.round(source.height * scale)),
  );
  let blob = await encode(canvas, "image/webp", quality);
  // Safari kan geen WebP maken en geeft dan stilletjes een (grote) PNG terug.
  if (blob?.type !== "image/webp") blob = await encode(canvas, "image/jpeg", quality);
  if (!blob) throw new Error("De foto kon niet worden verkleind.");
  return blob;
}

/** Maakt in de browser een klein en een groot formaat, plus de gemiddelde kleur. */
export async function processImage(file: File): Promise<ProcessedImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Dit bestand is geen leesbare foto.");
  }
  try {
    const thumb = await resize(bitmap, THUMB_WIDTH, 0.82);
    const large = await resize(bitmap, LARGE_WIDTH, 0.88);
    const [r, g, b] = draw(bitmap, 1, 1).context.getImageData(0, 0, 1, 1).data;
    const color = `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
    return { thumb, large, width: bitmap.width, height: bitmap.height, color };
  } finally {
    bitmap.close();
  }
}

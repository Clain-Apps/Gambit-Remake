import { useState, type ReactNode } from "react";
import type { GameImage } from "@/client/asset-preloading/game-image";

// Shows a registered picture. One that cannot be downloaded leaves its fallback, or nothing, in its
// place, never a broken image. Most art repeats what the words beside it say, so its alt text is empty.
export function GamePicture({
  image,
  alt = "",
  className,
  fallback = null,
}: {
  image: GameImage;
  alt?: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const [missingImage, setMissingImage] = useState<GameImage>();
  if (missingImage === image) return fallback;

  return (
    // Already optimised by Next.js when the image was registered.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...image.attributes}
      alt={alt}
      className={className}
      decoding="async"
      draggable={false}
      onError={() => setMissingImage(image)}
    />
  );
}

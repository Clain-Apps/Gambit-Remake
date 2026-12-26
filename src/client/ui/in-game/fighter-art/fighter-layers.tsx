import type { FighterLayer } from "./picture-fighter";

// For inside an <svg>, measured in pixels of the canvas the pictures were painted on.
export function FighterLayers({ layers }: { layers: FighterLayer[] }) {
  return layers.map(({ name, image, place, opacity }) => (
    <image
      key={name}
      href={image.attributes.src}
      {...place}
      preserveAspectRatio="none"
      opacity={opacity === 1 ? undefined : opacity.toFixed(2)}
    />
  ));
}

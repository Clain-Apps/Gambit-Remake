import type { VenueName } from "./fight-venues";
import { venueSize } from "./painted-pixels";
import { venuePictures } from "./venue-pictures";

// Everything behind the fighters.
export function VenueRoom({ venue }: { venue: VenueName }) {
  return <VenueLayer source={venuePictures[venue].room.attributes.src} />;
}

// A picture that covers the whole venue.
export function VenueLayer({ source }: { source: string }) {
  // The bottom of the picture is at 0, and the scene grows upwards into negative numbers.
  return (
    <image
      href={source}
      y={-venueSize.height}
      width={venueSize.width}
      height={venueSize.height}
      preserveAspectRatio="none"
    />
  );
}

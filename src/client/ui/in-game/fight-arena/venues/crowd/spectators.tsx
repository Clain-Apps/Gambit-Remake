import { useEffect, useState, useSyncExternalStore } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import type { VenueName } from "../fight-venues";
import { PaintedPixels, paintedSize } from "../painted-pixels";
import { spectatorPictures } from "../venue-pictures";
import { chooseCrowdPoses, stillCrowd, type SpectatorName } from "./choose-crowd-poses";

type Seat = { x: number; y: number; width: number; height: number };

const seats: Record<VenueName, Record<SpectatorName, Seat>> = {
  "bookies-cellar": {
    capped: {
      x: 258,
      y: 880,
      width: 74,
      height: 74,
    },
    bald: {
      x: 1320,
      y: 880,
      width: 77,
      height: 77,
    },
    ponytail: {
      x: 397,
      y: 882,
      width: 73,
      height: 73,
    },
  },
  "under-the-alley": {
    capped: {
      x: 217,
      y: 879,
      width: 74,
      height: 74,
    },
    bald: {
      x: 1391,
      y: 879,
      width: 77,
      height: 77,
    },
    ponytail: {
      x: 353,
      y: 882,
      width: 73,
      height: 73,
    },
  },
};

const pictureEdgeId = "venue-picture-edge";

// Three spectators who watch from in front of the fence, with their backs to whoever is looking.
export function Spectators({
  venue,
  milliseconds,
  isFightOn,
  seed,
}: {
  venue: VenueName;
  milliseconds: number;
  isFightOn: boolean;
  seed: number;
}) {
  const isReady = useSpectatorPictures();
  const prefersNoMotion = usePrefersNoMotion();
  const canMove = isFightOn && isReady && !prefersNoMotion;
  const poses = canMove ? chooseCrowdPoses(milliseconds, seed) : stillCrowd;

  return (
    <PaintedPixels>
      {/* They are cut off below, which would show when the camera sees past the picture. */}
      <clipPath id={pictureEdgeId}>
        <rect width={paintedSize.width} height={paintedSize.height} />
      </clipPath>
      <g clipPath={`url(#${pictureEdgeId})`}>
        {(["capped", "bald", "ponytail"] as const).map((name) => (
          <image
            key={name}
            href={spectatorPictures[name][poses[name]].attributes.src}
            {...seats[venue][name]}
          />
        ))}
      </g>
    </PaintedPixels>
  );
}

// Decodes every pose first, and holds on to them, so that a new pose never flashes.
function useSpectatorPictures(): boolean {
  const [decodedPictures, setDecodedPictures] = useState<HTMLImageElement[]>([]);

  useEffect(() => {
    let isWatching = true;
    Promise.all(Object.values(spectatorPictures).flat().map(decodeImage)).then(
      (pictures) => {
        if (isWatching) setDecodedPictures(pictures);
      },
      // Without the pictures, they sit still.
      () => undefined,
    );
    return () => {
      isWatching = false;
    };
  }, []);

  return decodedPictures.length > 0;
}

function usePrefersNoMotion(): boolean {
  return useSyncExternalStore(watchMotionPreference, readMotionPreference, () => false);
}

function watchMotionPreference(onChange: () => void): () => void {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

function readMotionPreference(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

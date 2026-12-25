import { useEffect, useRef, useState } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import type { FighterPortrait } from "@/shared-types/game/portrait";
import { fighterBodies } from "./fighter-pictures";

// Gets the bodies of everybody in a fight ready to draw, and says whose are. Only these are decoded,
// and they are let go afterwards, because decoding all the art would fill a phone's memory. A fighter
// whose art is incomplete is never listed.
export function useFighterArt(portraits: FighterPortrait[]): ReadonlySet<FighterPortrait> {
  const [readyPortraits, setReadyPortraits] = useState<ReadonlySet<FighterPortrait>>(new Set());
  // Keeps the browser from throwing the pictures away between two frames.
  const decodedPictures = useRef(new Map<FighterPortrait, HTMLImageElement[]>());
  const cast = [...new Set(portraits)].toSorted().join(" ");

  useEffect(() => {
    const decoded = decodedPictures.current;
    let isWatching = true;

    async function prepare(portrait: FighterPortrait): Promise<void> {
      const pictures = await Promise.all(
        [...new Set(Object.values(fighterBodies[portrait]))].map(decodeImage),
      );
      if (!isWatching) return;
      decoded.set(portrait, pictures);
      setReadyPortraits(new Set(decoded.keys()));
    }

    for (const portrait of cast.split(" ").filter((name) => name !== "")) {
      // Without the pictures, the fighter stays a plain figure.
      prepare(portrait as FighterPortrait).catch(() => undefined);
    }
    return () => {
      isWatching = false;
      decoded.clear();
    };
  }, [cast]);

  return readyPortraits;
}

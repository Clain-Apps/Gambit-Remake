import { useEffect, useRef, useState } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import { listPicturesOfLook, nameLook, type FighterLook } from "./fighter-look";

// Gets the pictures of everybody in a fight ready to draw, and names the looks that are. Only these are decoded,
// and they are let go afterwards, because decoding all the art would fill a phone's memory. A fighter
// whose art is incomplete is never listed.
export function useFighterArt(looks: FighterLook[]): ReadonlySet<string> {
  const [readyLooks, setReadyLooks] = useState<ReadonlySet<string>>(new Set());
  // Keeps the browser from throwing the pictures away between two frames.
  const decodedPictures = useRef(new Map<string, HTMLImageElement[]>());
  // The same text for the same looks, so that nothing is fetched again on every drawing.
  const cast = JSON.stringify(
    [...new Map(looks.map((look) => [nameLook(look), look]))]
      .toSorted(([one], [other]) => one.localeCompare(other))
      .map(([, look]) => look),
  );

  useEffect(() => {
    const decoded = decodedPictures.current;
    let isWatching = true;

    async function prepare(look: FighterLook): Promise<void> {
      const pictures = await Promise.all(listPicturesOfLook(look).map(decodeImage));
      if (!isWatching) return;
      decoded.set(nameLook(look), pictures);
      setReadyLooks(new Set(decoded.keys()));
    }

    for (const look of JSON.parse(cast) as FighterLook[]) {
      // Without the pictures, the fighter stays a plain figure.
      prepare(look).catch(() => undefined);
    }
    return () => {
      isWatching = false;
      decoded.clear();
    };
  }, [cast]);

  return readyLooks;
}

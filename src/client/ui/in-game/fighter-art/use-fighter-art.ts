import { useEffect, useRef, useState } from "react";
import { decodeImage } from "@/client/asset-preloading/game-image";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { fighterPictures } from "./fighter-pictures";
import { listPicturesInFight } from "./picture-fighter";

// Gets the pictures of everybody in a fight ready to draw, and says whether somebody's are. Only these
// are decoded, and they are let go afterwards, because decoding all the art would fill a phone's memory.
export function useFighterArt(looks: FighterLook[]): (look: FighterLook) => boolean {
  const [readyNames, setReadyNames] = useState<ReadonlySet<string>>(new Set());
  // Keeps the browser from throwing the pictures away between two frames.
  const decodedPictures = useRef<HTMLImageElement[]>([]);
  const neededNames = [
    ...new Set(looks.flatMap((look) => listPicturesInFight(look).map(({ name }) => name))),
  ]
    .toSorted()
    .join(" ");

  useEffect(() => {
    let isWatching = true;

    async function prepare(): Promise<void> {
      const names = neededNames.split(" ").filter((name) => fighterPictures.has(name));
      const pictures = await Promise.all(
        names.map((name) =>
          // Without all of their pictures, a fighter stays a plain figure.
          decodeImage(fighterPictures.get(name)!.image).catch(() => null),
        ),
      );
      if (!isWatching) return;
      decodedPictures.current = pictures.filter((picture) => picture !== null);
      setReadyNames(new Set(names.filter((_, index) => pictures[index] !== null)));
    }

    void prepare();
    return () => {
      isWatching = false;
      decodedPictures.current = [];
    };
  }, [neededNames]);

  return (look) => listPicturesInFight(look).every(({ name }) => readyNames.has(name));
}

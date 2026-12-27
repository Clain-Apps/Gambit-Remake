import { useEffect, useRef, useState } from "react";
import { decodeImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { FighterLook } from "@/shared-types/game/fighter-look";
import { listFighterImages } from "../fighter-generations/read-fighter-sprite";

// Gets the pictures of everybody in a fight ready to draw, and says whether somebody's are. Only these
// are decoded, and they are let go afterwards, because decoding all the art would fill a phone's memory.
export function useFighterArt(looks: FighterLook[]): (look: FighterLook) => boolean {
  const [readyAddresses, setReadyAddresses] = useState<ReadonlySet<string>>(new Set());
  // Keeps the browser from throwing the pictures away between two frames.
  const decodedPictures = useRef<HTMLImageElement[]>([]);
  const neededImages = new Map<string, GameImage>(
    looks.flatMap(listFighterImages).map((image) => [image.attributes.src, image]),
  );
  const neededAddresses = [...neededImages.keys()].toSorted().join(" ");
  const images = useRef(neededImages);
  useEffect(() => {
    images.current = neededImages;
  });

  useEffect(() => {
    let isWatching = true;

    async function prepare(): Promise<void> {
      const addresses = neededAddresses.split(" ").filter((address) => images.current.has(address));
      const pictures = await Promise.all(
        addresses.map((address) =>
          // Without all of their pictures, a fighter stays a stick figure.
          decodeImage(images.current.get(address)!).catch(() => null),
        ),
      );
      if (!isWatching) return;
      decodedPictures.current = pictures.filter((picture) => picture !== null);
      setReadyAddresses(new Set(addresses.filter((_, index) => pictures[index] !== null)));
    }

    void prepare();
    return () => {
      isWatching = false;
      decodedPictures.current = [];
    };
  }, [neededAddresses]);

  return (look) =>
    listFighterImages(look).every((image) => readyAddresses.has(image.attributes.src));
}

import { getImageProps, type StaticImageData } from "next/image";
import type { AssetStage } from "./asset-preloader";
import { gambitAssets } from "./gambit-assets";

// What an <img> needs to show a picture. The preloader and the screens use the very same values, so
// the browser always picks the file it already has.
export type GameImage = {
  attributes: {
    src: string;
    srcSet: string | undefined;
    sizes: string | undefined;
    width: number;
    height: number;
  };
};

type ImageRegistration = {
  source: StaticImageData;
  neededFor: AssetStage;
  // The largest width it is shown at, in CSS pixels. Everywhere it appears then shares one file,
  // however small it is drawn there, and turning a phone round downloads nothing new.
  width?: number;
  // Instead of a width, for a scene that fills the screen.
  sizes?: string;
  // A media query. Elsewhere the picture is not downloaded ahead of time.
  onlyWhen?: string;
  // Shows the file exactly as it is, for small art that is already the right size.
  isReadyMade?: boolean;
};

const downloadTimeoutMilliseconds = 20_000;

// Every picture is made here, which is what puts it on the preloader's list. Next.js names each file
// after its contents and lets browsers keep it for good, so a changed picture is a new address and an
// unchanged one is never downloaded twice.
export function registerImage({
  source,
  neededFor,
  width,
  sizes,
  onlyWhen,
  isReadyMade,
}: ImageRegistration): GameImage {
  const { props } = getImageProps({
    src: source,
    alt: "",
    width,
    sizes,
    unoptimized: isReadyMade,
  });
  const image: GameImage = {
    attributes: {
      src: props.src,
      srcSet: props.srcSet,
      sizes: props.sizes,
      width: Number(props.width),
      height: Number(props.height),
    },
  };
  gambitAssets.register({
    key: props.src,
    neededFor,
    download: () => downloadImage(image, neededFor),
    isNeededHere: onlyWhen === undefined ? undefined : () => window.matchMedia(onlyWhen).matches,
  });
  return image;
}

// For drawing a picture on a canvas. Rejects when it cannot be downloaded.
export async function decodeImage({ attributes }: GameImage): Promise<HTMLImageElement> {
  const element = new Image();
  if (attributes.sizes !== undefined) element.sizes = attributes.sizes;
  if (attributes.srcSet !== undefined) element.srcset = attributes.srcSet;
  element.src = attributes.src;
  await element.decode();
  return element;
}

// Leaves the file in the browser's cache. The element is let go as soon as it has loaded, without
// decoding it, so preloading does not fill a phone's memory with pictures nobody is looking at.
function downloadImage({ attributes }: GameImage, neededFor: AssetStage): Promise<void> {
  return new Promise((resolve, reject) => {
    const element = new Image();

    function finish(settle: () => void): void {
      clearTimeout(timeout);
      element.onload = null;
      element.onerror = null;
      settle();
    }

    const timeout = setTimeout(() => {
      finish(() => reject(new Error(`Too slow: ${attributes.src}`)));
      // Stops the download.
      element.removeAttribute("srcset");
      element.src = "";
    }, downloadTimeoutMilliseconds);

    element.onload = () => finish(resolve);
    element.onerror = () => finish(() => reject(new Error(`Missing: ${attributes.src}`)));
    element.fetchPriority = neededFor === "entrance" ? "high" : "low";
    // The source comes last, once the browser knows which file it should choose.
    if (attributes.sizes !== undefined) element.sizes = attributes.sizes;
    if (attributes.srcSet !== undefined) element.srcset = attributes.srcSet;
    element.src = attributes.src;
  });
}

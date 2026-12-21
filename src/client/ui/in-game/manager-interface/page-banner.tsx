import type { GameImage } from "@/client/asset-preloading/game-image";
import { GamePicture } from "@/client/ui/game-picture";
import styles from "./manager-interface.module.scss";
import { PageTitle } from "./page-title";

// A page's title over a wide picture.
export function PageBanner({ image, title }: { image: GameImage; title: string }) {
  return (
    <div className={styles.pageBanner}>
      <GamePicture image={image} className={styles.pageBannerArt} />
      <PageTitle>{title}</PageTitle>
    </div>
  );
}

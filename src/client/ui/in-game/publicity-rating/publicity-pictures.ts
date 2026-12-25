import { registerImage } from "@/client/asset-preloading/game-image";
import publicityTicket from "./publicity-ticket.webp";

export const publicityTicketPicture = registerImage({
  source: publicityTicket,
  neededFor: "game-start",
  width: 96,
});

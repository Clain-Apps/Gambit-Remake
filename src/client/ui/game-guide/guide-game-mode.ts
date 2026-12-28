import { createContext } from "react";
import type { GameMode } from "@/shared-types/game/game-mode";

// Which game the guide is explaining. Whoever knows says so above it; nobody else has to pass it on.
export const GuideGameMode = createContext<GameMode>("advanced");

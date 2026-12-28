"use client";

import { useState } from "react";
import { DevPageHeader } from "@/client/ui/dev-dashboard/dev-page-header";
import { Drawn2dTab } from "./drawn-2d-tab";
import styles from "./fighter-model-lab.module.scss";
import { Model3dTab } from "./model-3d-tab";

const tabs = { "3d": "3D", "2d": "2D" };
type Tab = keyof typeof tabs;

// For developing the game: the 3D characters and their animations, and the older 2D art.
export function FighterModelLab() {
  const [openTab, setOpenTab] = useState<Tab>("3d");

  return (
    <div className={styles.lab}>
      <DevPageHeader title="Fighter models" backTo="/dashboard" />
      <div className={styles.panel}>
        <div className={styles.tabs} role="tablist">
          {(Object.keys(tabs) as Tab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={openTab === tab}
              onClick={() => setOpenTab(tab)}
            >
              {tabs[tab]}
            </button>
          ))}
        </div>
        <div className={styles.tabPanel} role="tabpanel">
          {openTab === "3d" ? <Model3dTab /> : <Drawn2dTab />}
        </div>
      </div>
    </div>
  );
}

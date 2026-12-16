"use client";

import { useEffect } from "react";
import { defineAppElements } from "@app-framework/ui";
import "@app-framework/ui/styles.css";

export function RegisterAppElements() {
  useEffect(() => {
    defineAppElements();
  }, []);
  return null;
}

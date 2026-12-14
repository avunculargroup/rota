"use client";
import { useEffect } from "react";
import { demoStore, type DemoStoreApi } from "@/store/useDemoStore";

declare global {
  interface Window {
    __rota?: DemoStoreApi;
  }
}

/** Exposes the demo store as window.__rota so end-to-end tests can drive it. Sample data only. */
export function StoreHandle() {
  useEffect(() => {
    window.__rota = demoStore;
  }, []);
  return null;
}

"use client";

import { SelectionProvider } from "@/ui/hooks/useSelection";
import { ListPanel } from "./ListPanel";
import { DetailPanel } from "./DetailPanel";
import { Canvas } from "./Canvas";

export function Layout() {
  return (
    <SelectionProvider>
      <div className="flex h-screen w-screen overflow-hidden">
        <ListPanel />
        <Canvas />
        <DetailPanel />
      </div>
    </SelectionProvider>
  );
}

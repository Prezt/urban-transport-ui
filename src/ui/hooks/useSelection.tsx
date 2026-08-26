"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type Selection =
  | { kind: "station"; id: string }
  | { kind: "route"; id: string }
  | null;

type SelectionCtx = {
  selection: Selection;
  select: (s: Selection) => void;
};

const Ctx = createContext<SelectionCtx | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>(null);
  return (
    <Ctx.Provider value={{ selection, select: setSelection }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSelection(): SelectionCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSelection outside SelectionProvider");
  return ctx;
}

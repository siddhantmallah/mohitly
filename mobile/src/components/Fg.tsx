import { createContext, useContext, type ReactNode } from 'react';
import { C } from '@/theme/tokens';

/** Text and icon colour for the surface they sit on. Lime and dark surfaces set their own, so
 *  content inside them stays readable in both light and dark mode. */
export const Fg = createContext<string | null>(null);

export function OnSurface({ color, children }: { color: string; children: ReactNode }) {
  return <Fg.Provider value={color}>{children}</Fg.Provider>;
}

/** Content on lime: always dark. */
export function OnLime({ children }: { children: ReactNode }) {
  return <Fg.Provider value={C.onLime}>{children}</Fg.Provider>;
}

export const useFg = () => useContext(Fg) ?? C.ink;

// Reminders need the phone app; in the browser preview they do nothing.
import type { Planned, Repeating } from './reminders';

export const allowed = async () => true;
export const askPermission = async () => true;
export const onTime = async (): Promise<boolean | null> => null;
export const askOnTime = async () => true;
export const schedule = async (_list: Planned[], _repeating: Repeating[]) => { void _list; void _repeating; };
export const sendTest = async () => {};
export const onTap = (_handle: (url: string, action: string) => void) => { void _handle; return () => {}; };

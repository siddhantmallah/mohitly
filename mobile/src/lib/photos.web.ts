import type { Bytes } from './cloudStore';

export const localPhoto = (_name: string): string | undefined => { void _name; return undefined; };
export const readPhoto = async (_uri: string): Promise<Bytes | null> => { void _uri; return null; };
export const savePhoto = async (name: string, _bytes: Bytes) => { void _bytes; return name; };

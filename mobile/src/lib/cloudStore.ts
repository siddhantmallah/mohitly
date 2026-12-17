// Where a signed-in diary is copied to. Two versions: the person's own Google Drive (drive.ts), and a
// pretend one for test builds (demo.ts).
export type Bytes = Uint8Array<ArrayBuffer>;
export type RemoteFile = { id: string; name: string; /** Changes whenever the content does. */ rev: string; at: string };
export type CloudStore = {
  list(): Promise<RemoteFile[]>;
  readText(id: string): Promise<string>;
  readBytes(id: string): Promise<Bytes>;
  write(name: string, data: string | Bytes, id?: string): Promise<RemoteFile>;
  remove(id: string): Promise<void>;
};

export class CloudError extends Error {
  kind: 'offline' | 'auth' | 'full' | 'other';
  constructor(kind: CloudError['kind'], message: string) {
    super(message);
    this.kind = kind;
  }
}

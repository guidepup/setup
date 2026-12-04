declare module "@guidepup/record" {
  export function macOSRecord(path: string): () => Promise<void>;
}

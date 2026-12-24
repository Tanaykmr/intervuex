declare global {
  interface ImportMeta {
    glob(patterns: string | string[]): Record<string, () => Promise<any>>;
  }
}

export const modules = import.meta.glob(["./**/*.{js,ts}", "!./**/*.*.{js,ts}"]);

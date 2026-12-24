export const SOURCES: Record<string, string[]>
export const STATIC_PAGES: string[]
export function sourcesFor(route: string): string[] | undefined
export function gitLastmod(files: string[], fallback?: string | null): string | null
export function lastmodKeys(): string[]
export function sourceHash(key: string): string
export function readManifest(): Record<string, { date: string; hash: string }>
export function manifestLastmod(files: string[], key: string): string | null
export function bumpManifest(opts?: { seed?: boolean }): Record<string, { date: string; hash: string }>
export function buildSitemap(lastmodFor?: (files: string[], key: string) => string | null): string

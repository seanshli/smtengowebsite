export const SOURCES: Record<string, string[]>
export function sourcesFor(route: string): string[] | undefined
export function gitLastmod(files: string[], fallback?: string): string
export function buildSitemap(lastmodFor?: (files: string[]) => string): string

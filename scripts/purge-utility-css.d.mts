export function purgeUtilityCss(css: string, usedTokens: Set<string>): { css: string; removed: number }
export function tokensOf(text: string): Set<string>
export function hasDynamicUtilityNames(sources: string[]): boolean

import short from './short.json'
const all = short as Record<string, Record<string, string>>
/** A few words for an option. The full name stays in the template and the guide. */
export const shortName = (leaf: string, option: string) => all[leaf]?.[option] ?? option

// People type "frizider" and "Anic"; the data says "Frižider" and "Anić".
const ACCENTS: Record<string, string> = { c: '[cčć]', s: '[sš]', z: '[zž]', d: '[dđ]' };

export const searchWords = (text: string) => text.split(/\s+/).filter(Boolean).slice(0, 8);

/** A pattern for one typed word. Everything special in it is escaped. */
export const wordPattern = (word: string) =>
  word
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'd')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[cszd]/g, (letter) => ACCENTS[letter]);

/** Every word has to appear in at least one of the fields. */
export function matchWords(text: string, fields: string[]) {
  const words = searchWords(text).map((word) => new RegExp(wordPattern(word), 'i'));
  return words.length ? { $and: words.map((pattern) => ({ $or: fields.map((field) => ({ [field]: pattern })) })) } : {};
}

const ASCII_FINAL_CONSONANT_LETTERS = new Set(['F', 'H', 'L', 'M', 'N', 'R', 'S', 'X']);
const DIGIT_HAS_FINAL_CONSONANT = [true, true, false, true, false, false, true, true, true, false];

const hasFinalConsonant = (value: string): boolean => {
  const lastCharacter = [...value.trim()].at(-1);
  if (!lastCharacter) return false;

  const codePoint = lastCharacter.codePointAt(0) ?? 0;
  if (codePoint >= 0xac00 && codePoint <= 0xd7a3) {
    return (codePoint - 0xac00) % 28 !== 0;
  }

  if (/\d/.test(lastCharacter)) {
    return DIGIT_HAS_FINAL_CONSONANT[Number(lastCharacter)] ?? false;
  }

  return ASCII_FINAL_CONSONANT_LETTERS.has(lastCharacter.toUpperCase());
};

export const asSubject = (value: string): string =>
  `${value}${hasFinalConsonant(value) ? '이' : '가'}`;

/** Rough token count for text an engine gave no numbers for: about four characters each. */
export const estimateTokens = (text: string) => Math.max(1, Math.ceil(text.length / 4));

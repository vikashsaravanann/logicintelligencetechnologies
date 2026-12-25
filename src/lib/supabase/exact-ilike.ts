/**
 * For an exact comparison that ignores upper and lower case. Without this, "_" and "%" in an address
 * match any character, so a_b@example.com would also find the records of axb@example.com.
 */
export function exactIlike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

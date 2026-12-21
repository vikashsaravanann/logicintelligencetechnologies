/**
 * Components that need the whole page in their theme (Logic app, Settings
 * modal, welcome gates) register here instead of saving and restoring the
 * <html> "dark" class themselves. Restoring a saved value breaks when they
 * close in a different order and leaves the page stuck in dark mode.
 */
export type ResolvedTheme = "light" | "dark";

export function createThemeOwners() {
  const owners: Array<{ id: symbol; theme: ResolvedTheme }> = [];
  return {
    add(theme: ResolvedTheme): symbol {
      const id = Symbol("theme-owner");
      owners.push({ id, theme });
      return id;
    },
    update(id: symbol, theme: ResolvedTheme): void {
      const o = owners.find((x) => x.id === id);
      if (o) o.theme = theme;
    },
    remove(id: symbol): void {
      const i = owners.findIndex((x) => x.id === id);
      if (i >= 0) owners.splice(i, 1);
    },
    /** The newest open owner's theme, else the site theme. */
    current(siteTheme: ResolvedTheme): ResolvedTheme {
      return owners.length ? owners[owners.length - 1].theme : siteTheme;
    },
    get size(): number {
      return owners.length;
    },
  };
}

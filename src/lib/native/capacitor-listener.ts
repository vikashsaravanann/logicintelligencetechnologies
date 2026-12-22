/**
 * Capacitor's App.addListener returns a Promise on iOS/web but a plain handle
 * through the Android native bridge (when the app loads our live website).
 * Calling `.then` on the handle crashed /logic on Android with
 * "addListener(...).then is not a function". This accepts either shape.
 */
export type ListenerHandle = { remove?: () => unknown };

export function trackListener(result: unknown, isDisposed: () => boolean, keep: (remove: () => void) => void): void {
  const safeRemove = (h: ListenerHandle | null | undefined) => () => {
    try {
      void Promise.resolve(h?.remove?.()).catch(() => undefined);
    } catch {
      /* already removed */
    }
  };
  void Promise.resolve(result as ListenerHandle | PromiseLike<ListenerHandle>)
    .then((handle) => {
      const remove = safeRemove(handle);
      if (isDisposed()) remove();
      else keep(remove);
    })
    .catch(() => undefined);
}

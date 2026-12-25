/**
 * Remembers the last argument and its result. Angular keeps an object literal written in a
 * template (`@let headers = { ... }`) the same while its values do not change, so a builder
 * fed with it runs again only when a translation changes.
 */
export function lastResult<A, R>(build: (arg: A) => R): (arg: A) => R {
  let last: { arg: A; result: R } | undefined;
  return (arg) => {
    if (!last || last.arg !== arg) {
      last = { arg, result: build(arg) };
    }
    return last.result;
  };
}

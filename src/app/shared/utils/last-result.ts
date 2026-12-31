export function lastResult<A, R>(build: (arg: A) => R): (arg: A) => R {
  let last: { arg: A; result: R } | undefined;
  return (arg) => {
    if (!last || last.arg !== arg) {
      last = { arg, result: build(arg) };
    }
    return last.result;
  };
}

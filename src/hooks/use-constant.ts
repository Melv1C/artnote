import { useState } from 'react';

/** The value `create` returns on the first render, kept until the component unmounts. */
export function useConstant<Value>(create: () => Value) {
  // oxlint-disable-next-line react/hook-use-state -- the value never changes, so it has no setter
  const [value] = useState(create);

  return value;
}

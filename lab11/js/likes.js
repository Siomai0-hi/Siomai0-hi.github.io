export function createCounter(start = 0) {
  let count = start;
  return (change = 1) => (count += change);
}

export function toggleInSet(set, id) {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

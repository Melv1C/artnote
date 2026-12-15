export const severity = (prefix: string, level: 'error' | 'off', names: string[]) =>
  Object.fromEntries(names.map(name => [`${prefix}/${name}`, level]));

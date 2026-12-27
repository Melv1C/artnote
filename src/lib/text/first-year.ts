/** The first four-digit year of a date in free text: « s.d. (c. 1880-1890) » is 1880. */
export function firstYear(date: string | null) {
  const year = /(?<!\d)\d{4}(?!\d)/u.exec(date ?? '');

  return year ? Number(year[0]) : null;
}

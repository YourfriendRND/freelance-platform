const DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

/** Берет календарную дату из начала строки, без сдвига по часовому поясу. */
export function toTaskDeadlineInputValue(deadline: string): string {
  const match = DATE_PREFIX.exec(deadline.trim());

  if (!match) {
    return '';
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const isSameDate =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return isSameDate ? `${match[1]}-${match[2]}-${match[3]}` : '';
}

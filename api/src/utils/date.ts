/**
 * Date utilities for consistent date handling, parsing, and formatting.
 */

/**
 * Parse an ISO date string into a Date object.
 * Returns null if the string is invalid.
 */
export function parseISODate(dateString: string): Date | null {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return null;
  }
  return date;
}

/**
 * Format a Date object as an ISO string (YYYY-MM-DDTHH:mm:ss.sssZ).
 */
export function formatISODate(date: Date): string {
  return date.toISOString();
}

/**
 * Get the start of a month in UTC (YYYY-MM-01T00:00:00.000Z).
 */
export function getMonthStart(date: Date): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  return new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
}

/**
 * Get the end of a month in UTC (last moment of the last day).
 */
export function getMonthEnd(date: Date): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  // First day of next month, then subtract 1 millisecond
  const nextMonth = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0, 0));
  return new Date(nextMonth.getTime() - 1);
}

/**
 * Check if a date is within a given month (YYYY-MM format).
 */
export function isInMonth(date: Date, monthString: string): boolean {
  const [year, month] = monthString.split('-').map(Number);
  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return false;
  }

  const dateYear = date.getUTCFullYear();
  const dateMonth = date.getUTCMonth() + 1; // getUTCMonth() is 0-indexed

  return dateYear === year && dateMonth === month;
}

/**
 * Get the current date in UTC.
 */
export function now(): Date {
  return new Date();
}

/**
 * Get a date at a specific UTC timestamp.
 * Useful for point-in-time balance queries.
 */
export function atTimestamp(timestamp: number | Date): Date {
  return new Date(timestamp);
}

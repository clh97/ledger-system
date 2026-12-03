/**
 * Money utilities for handling monetary amounts in integer cents.
 *
 * All amounts are stored and manipulated as integers (minor units / cents)
 * to avoid floating-point precision errors. For example:
 *   - $10.50 is stored as 1050 cents
 *   - €5.99 is stored as 599 cents (euro cents)
 *
 * This ensures accurate arithmetic and prevents rounding bugs.
 */

/**
 * Convert a decimal amount (dollars, euros, etc.) to integer cents.
 * Rounds to the nearest cent using standard rounding.
 *
 * @param amount The decimal amount (e.g., 10.50 for $10.50)
 * @returns The amount in integer cents (e.g., 1050 for $10.50)
 */
export function toCents(amount: number): number {
  // Multiply by 100 and round to nearest integer to avoid floating-point precision issues
  return Math.round(amount * 100);
}

/**
 * Convert integer cents back to a decimal amount.
 *
 * @param cents The amount in integer cents (e.g., 1050)
 * @returns The decimal amount (e.g., 10.50)
 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Format an amount in integer cents for display.
 * Returns a string with 2 decimal places.
 *
 * @param cents The amount in integer cents (e.g., 1050)
 * @param currency Optional currency symbol (default: '$')
 * @returns A formatted string (e.g., "$10.50")
 */
export function formatCents(cents: number, currency = '$'): string {
  const amount = fromCents(cents);
  return `${currency}${amount.toFixed(2)}`;
}

/**
 * Add two amounts in integer cents.
 *
 * @param a First amount in cents
 * @param b Second amount in cents
 * @returns The sum in cents
 */
export function addCents(a: number, b: number): number {
  return a + b;
}

/**
 * Subtract one amount in integer cents from another.
 *
 * @param a First amount in cents
 * @param b Amount to subtract in cents
 * @returns The difference in cents
 */
export function subtractCents(a: number, b: number): number {
  return a - b;
}

/**
 * Multiply an amount in cents by a decimal factor.
 * Rounds to the nearest cent.
 *
 * @param cents Amount in cents
 * @param factor Multiplier (e.g., 1.1 for 10% increase)
 * @returns The result in cents
 */
export function multiplyCents(cents: number, factor: number): number {
  return Math.round(cents * factor);
}

/**
 * Calculate a percentage of an amount in cents.
 * Rounds to the nearest cent.
 *
 * @param cents Amount in cents
 * @param percentage The percentage (e.g., 10 for 10%)
 * @returns The result in cents
 */
export function percentOfCents(cents: number, percentage: number): number {
  return Math.round(cents * percentage / 100);
}

/**
 * Validate that a value is a valid integer cent amount.
 * Returns true if the value is a safe integer.
 */
export function isValidCentAmount(cents: unknown): boolean {
  return Number.isSafeInteger(cents);
}

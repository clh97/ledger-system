/**
 * Base model utilities and types.
 * Provides common types and functions used across all Mongoose models.
 */

import { Document, Schema, Model } from 'mongoose';

/**
 * Common timestamp fields added to all documents.
 */
export interface BaseDocument extends Document {
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Monetary value stored in minor units (cents).
 * Always use integers to avoid floating-point rounding errors.
 */
export type MoneyValue = number; // in cents

/**
 * Convert cents to currency string representation.
 */
export function formatMoney(cents: MoneyValue): string {
  return (cents / 100).toFixed(2);
}

/**
 * Convert currency value to cents.
 */
export function toCents(currencyValue: number): MoneyValue {
  return Math.round(currencyValue * 100);
}

/**
 * Common schema configuration for all models.
 */
export const commonSchemaOptions = {
  timestamps: true,
  minimize: false,
};

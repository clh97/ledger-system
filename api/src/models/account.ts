/**
 * Account model and schema.
 * Represents a personal bank or cash account (checking, savings, credit, wallet).
 */

import { Schema, model, Document } from 'mongoose';
import { z } from 'zod';
import { BaseDocument, MoneyValue, commonSchemaOptions } from './model';

/**
 * Supported currency codes (ISO 4217).
 */
export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'] as const;
export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

/**
 * Account types.
 */
export const ACCOUNT_TYPES = ['checking', 'savings', 'credit', 'wallet', 'investment', 'loan'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/**
 * Account document interface.
 */
export interface IAccount extends BaseDocument {
  name: string;
  type: AccountType;
  currency: Currency;
  openingBalance: MoneyValue; // in cents
  currentBalance: MoneyValue; // in cents (cached, computed from transactions)
  isActive: boolean;
  notes?: string;
}

/**
 * Zod validation schema for Account creation and updates.
 */
export const AccountCreateSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(ACCOUNT_TYPES),
  currency: z.enum(SUPPORTED_CURRENCIES),
  openingBalance: z.number().int(), // in cents
  notes: z.string().optional(),
});

export const AccountUpdateSchema = AccountCreateSchema.partial().omit({
  currency: true, // currency should not be changed after account creation
});

export type CreateAccountInput = z.infer<typeof AccountCreateSchema>;
export type UpdateAccountInput = z.infer<typeof AccountUpdateSchema>;

/**
 * Mongoose schema for Account.
 */
const AccountSchema = new Schema<IAccount>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    type: {
      type: String,
      enum: ACCOUNT_TYPES,
      required: true,
    },
    currency: {
      type: String,
      enum: SUPPORTED_CURRENCIES,
      required: true,
    },
    openingBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    currentBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  commonSchemaOptions
);

// Create index for account lookups
AccountSchema.index({ name: 1 });
AccountSchema.index({ isActive: 1 });

/**
 * Account model.
 */
export const Account = model<IAccount>('Account', AccountSchema);

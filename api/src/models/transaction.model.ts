/**
 * Transaction model and schema.
 * Represents inflows and outflows tied to an account.
 */

import { Schema, model, Document, Types } from 'mongoose';
import { z } from 'zod';
import { BaseDocument, MoneyValue, commonSchemaOptions } from './model';

/**
 * Supported expense categories.
 */
export const TRANSACTION_CATEGORIES = [
  'salary',
  'freelance',
  'investment',
  'groceries',
  'dining',
  'transportation',
  'utilities',
  'entertainment',
  'healthcare',
  'shopping',
  'housing',
  'insurance',
  'subscriptions',
  'transfer',
  'other',
] as const;
export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

/**
 * Transaction type.
 */
export const TRANSACTION_TYPES = ['income', 'expense', 'transfer'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

/**
 * Transaction document interface.
 */
export interface ITransaction extends BaseDocument {
  accountId: Types.ObjectId;
  amount: MoneyValue; // in cents (positive value; type indicates direction)
  type: TransactionType;
  category: TransactionCategory;
  occurredAt: Date;
  description: string;
  merchant?: string;
  projectId?: Types.ObjectId;
  notes?: string;
  isReconciled?: boolean;
}

/**
 * Zod validation schema for Transaction creation and updates.
 */
export const TransactionCreateSchema = z.object({
  accountId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID'),
  amount: z.number().int().positive('Amount must be positive'),
  type: z.enum(TRANSACTION_TYPES),
  category: z.enum(TRANSACTION_CATEGORIES),
  occurredAt: z.string().datetime().or(z.date()),
  description: z.string().min(1).max(500),
  merchant: z.string().max(255).optional(),
  projectId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid project ID').optional(),
  notes: z.string().optional(),
  isReconciled: z.boolean().optional(),
});

export const TransactionUpdateSchema = TransactionCreateSchema.partial().omit({
  accountId: true, // account should not change after creation
});

export type CreateTransactionInput = z.infer<typeof TransactionCreateSchema>;
export type UpdateTransactionInput = z.infer<typeof TransactionUpdateSchema>;

/**
 * Mongoose schema for Transaction.
 */
const TransactionSchema = new Schema<ITransaction>(
  {
    accountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    type: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
    },
    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: true,
    },
    occurredAt: {
      type: Date,
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 500,
      trim: true,
    },
    merchant: {
      type: String,
      maxlength: 255,
      trim: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
    },
    notes: {
      type: String,
      trim: true,
    },
    isReconciled: {
      type: Boolean,
      default: false,
    },
  },
  commonSchemaOptions
);

// Performance indexes as per requirements
// Index for point-in-time balance lookups
TransactionSchema.index({ accountId: 1, occurredAt: 1 });
// Index for monthly category aggregations
TransactionSchema.index({ category: 1, occurredAt: 1 });
// Index for project rollups
TransactionSchema.index({ projectId: 1, occurredAt: 1 });
// Index for account transaction filtering
TransactionSchema.index({ accountId: 1 });
// Index for category filtering
TransactionSchema.index({ category: 1 });

/**
 * Transaction model.
 */
export const Transaction = model<ITransaction>('Transaction', TransactionSchema);

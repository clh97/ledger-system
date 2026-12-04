/**
 * Budget model and schema.
 * Represents monthly category budgets for expense tracking and planning.
 */

import { Schema, model, Document, Types } from 'mongoose';
import { z } from 'zod';
import { BaseDocument, MoneyValue, commonSchemaOptions } from './model';
import { TRANSACTION_CATEGORIES, TransactionCategory } from './transaction.model';

/**
 * Budget document interface.
 * Represents a monthly limit for a specific category.
 */
export interface IBudget extends BaseDocument {
  month: string; // ISO format: YYYY-MM
  category: TransactionCategory;
  limit: MoneyValue; // in cents
  notes?: string;
}

/**
 * Zod validation schema for Budget creation and updates.
 */
export const BudgetCreateSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format'),
  category: z.enum(TRANSACTION_CATEGORIES),
  limit: z.number().int().positive('Budget limit must be positive'),
  notes: z.string().optional(),
});

export const BudgetUpdateSchema = BudgetCreateSchema.partial();

export type CreateBudgetInput = z.infer<typeof BudgetCreateSchema>;
export type UpdateBudgetInput = z.infer<typeof BudgetUpdateSchema>;

/**
 * Mongoose schema for Budget.
 */
const BudgetSchema = new Schema<IBudget>(
  {
    month: {
      type: String,
      required: true,
      validate: {
        validator: (v: string) => /^\d{4}-\d{2}$/.test(v),
        message: 'Month must be in YYYY-MM format',
      },
      index: true,
    },
    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: true,
      index: true,
    },
    limit: {
      type: Number,
      required: true,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  commonSchemaOptions
);

// Ensure one budget per category per month
BudgetSchema.index({ month: 1, category: 1 }, { unique: true });

/**
 * Budget model.
 */
export const Budget = model<IBudget>('Budget', BudgetSchema);

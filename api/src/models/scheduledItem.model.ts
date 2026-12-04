/**
 * Scheduled Item model and schema.
 * Represents future or recurring bills, income, and planned transactions for cash flow projection.
 */

import { Schema, model, Document, Types } from 'mongoose';
import { z } from 'zod';
import { BaseDocument, MoneyValue, commonSchemaOptions } from './model';
import { TRANSACTION_CATEGORIES, TransactionCategory } from './transaction.model';

/**
 * Recurrence pattern for scheduled items.
 */
export const RECURRENCE_PATTERNS = ['once', 'daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'] as const;
export type RecurrencePattern = (typeof RECURRENCE_PATTERNS)[number];

/**
 * Scheduled item type.
 */
export const SCHEDULED_ITEM_TYPES = ['bill', 'income', 'transfer'] as const;
export type ScheduledItemType = (typeof SCHEDULED_ITEM_TYPES)[number];

/**
 * Scheduled Item document interface.
 */
export interface IScheduledItem extends BaseDocument {
  accountId: Types.ObjectId;
  description: string;
  amount: MoneyValue; // in cents
  type: ScheduledItemType; // bill, income, transfer
  category: TransactionCategory;
  startDate: Date;
  endDate?: Date; // null if recurring indefinitely
  recurrence: RecurrencePattern;
  nextOccurrence: Date;
  projectId?: Types.ObjectId;
  notes?: string;
  isActive: boolean;
}

/**
 * Zod validation schema for Scheduled Item creation and updates.
 */
export const ScheduledItemCreateSchema = z.object({
  accountId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID'),
  description: z.string().min(1).max(500),
  amount: z.number().int().positive('Amount must be positive'),
  type: z.enum(SCHEDULED_ITEM_TYPES),
  category: z.enum(TRANSACTION_CATEGORIES),
  startDate: z.string().datetime().or(z.date()),
  endDate: z.string().datetime().or(z.date()).optional(),
  recurrence: z.enum(RECURRENCE_PATTERNS),
  nextOccurrence: z.string().datetime().or(z.date()),
  projectId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid project ID').optional(),
  notes: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const ScheduledItemUpdateSchema = ScheduledItemCreateSchema.partial().omit({
  accountId: true,
});

export type CreateScheduledItemInput = z.infer<typeof ScheduledItemCreateSchema>;
export type UpdateScheduledItemInput = z.infer<typeof ScheduledItemUpdateSchema>;

/**
 * Mongoose schema for Scheduled Item.
 */
const ScheduledItemSchema = new Schema<IScheduledItem>(
  {
    accountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 500,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    type: {
      type: String,
      enum: SCHEDULED_ITEM_TYPES,
      required: true,
    },
    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: {
      type: Date,
    },
    recurrence: {
      type: String,
      enum: RECURRENCE_PATTERNS,
      required: true,
    },
    nextOccurrence: {
      type: Date,
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
    },
    notes: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  commonSchemaOptions
);

// Indexes for cash flow projection queries
ScheduledItemSchema.index({ accountId: 1, nextOccurrence: 1 });
ScheduledItemSchema.index({ isActive: 1, nextOccurrence: 1 });

/**
 * Scheduled Item model.
 */
export const ScheduledItem = model<IScheduledItem>('ScheduledItem', ScheduledItemSchema);

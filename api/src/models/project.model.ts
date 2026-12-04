/**
 * Project model and schema.
 * Represents named expense buckets for grouping related transactions and tracking spending.
 */

import { Schema, model, Document, Types } from 'mongoose';
import { z } from 'zod';
import { BaseDocument, MoneyValue, commonSchemaOptions } from './model';

/**
 * Project status.
 */
export const PROJECT_STATUSES = ['active', 'completed', 'paused', 'archived'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/**
 * Project document interface.
 */
export interface IProject extends BaseDocument {
  name: string;
  description?: string;
  budget?: MoneyValue; // in cents (optional target budget)
  currentSpend: MoneyValue; // in cents (cached, computed from transactions)
  status: ProjectStatus;
  startDate: Date;
  endDate?: Date;
  notes?: string;
  transactionCount?: number; // cached count of linked transactions
}

/**
 * Zod validation schema for Project creation and updates.
 */
export const ProjectCreateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  budget: z.number().int().positive('Budget must be positive').optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  startDate: z.string().datetime().or(z.date()),
  endDate: z.string().datetime().or(z.date()).optional(),
  notes: z.string().optional(),
});

export const ProjectUpdateSchema = ProjectCreateSchema.partial();

export type CreateProjectInput = z.infer<typeof ProjectCreateSchema>;
export type UpdateProjectInput = z.infer<typeof ProjectUpdateSchema>;

/**
 * Mongoose schema for Project.
 */
const ProjectSchema = new Schema<IProject>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
      index: true,
    },
    description: {
      type: String,
      maxlength: 1000,
      trim: true,
    },
    budget: {
      type: Number,
      min: 0,
    },
    currentSpend: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'active',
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
    notes: {
      type: String,
      trim: true,
    },
    transactionCount: {
      type: Number,
      default: 0,
    },
  },
  commonSchemaOptions
);

// Indexes for project queries
ProjectSchema.index({ status: 1 });
ProjectSchema.index({ name: 1 });

/**
 * Project model.
 */
export const Project = model<IProject>('Project', ProjectSchema);

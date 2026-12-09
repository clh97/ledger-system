/**
 * Budget and scheduled items service layer.
 * Handles budget management, cash flow projections, and recurring payment calculations.
 *
 * MONEY SEMANTICS:
 * - All amounts stored as positive integers in cents
 * - Income items: add to balance
 * - Expense items: subtract from balance
 * - The sign is determined by `type` field, not the amount sign
 *
 * RECURRING PATTERNS:
 * - 'once': occurs on startDate only
 * - 'daily': occurs every day until endDate (or indefinitely)
 * - 'weekly': occurs every 7 days
 * - 'biweekly': occurs every 14 days
 * - 'monthly': occurs on same day each month
 * - 'quarterly': occurs every 3 months
 * - 'yearly': occurs every 12 months
 */

import { Types } from 'mongoose';
import { Budget, IBudget, CreateBudgetInput, UpdateBudgetInput } from '../models/budget.model';
import {
  ScheduledItem,
  IScheduledItem,
  CreateScheduledItemInput,
  UpdateScheduledItemInput,
} from '../models/scheduledItem.model';
import { Account } from '../models/account';
import { Transaction } from '../models/transaction.model';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { getMonthStart, getMonthEnd, isInMonth } from '../utils/date';

/**
 * List all budgets, optionally filtered by month.
 */
export async function listBudgets(month?: string): Promise<IBudget[]> {
  try {
    const filter: Record<string, any> = {};
    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) {
        throw createAppError('INVALID_MONTH', 'Month must be in YYYY-MM format', 400);
      }
      filter.month = month;
    }

    return await Budget.find(filter).sort({ month: -1, category: 1 }).lean();
  } catch (error) {
    logger.error('Failed to list budgets', error);
    throw error;
  }
}

/**
 * Create a new budget for a specific month and category.
 * Ensures only one budget per category per month.
 */
export async function createBudget(input: CreateBudgetInput): Promise<IBudget> {
  try {
    // Check if budget already exists for this month/category
    const existing = await Budget.findOne({
      month: input.month,
      category: input.category,
    });

    if (existing) {
      throw createAppError(
        'DUPLICATE_ENTRY',
        `Budget already exists for ${input.month} ${input.category}`,
        409
      );
    }

    const budget = new Budget(input);
    await budget.save();
    logger.info(`Budget created: ${input.month} ${input.category}`);
    return budget.toObject();
  } catch (error) {
    logger.error('Failed to create budget', error);
    throw error;
  }
}

/**
 * List scheduled items (recurring and future transactions).
 * Optionally filter by account and/or active status.
 */
export async function listScheduledItems(
  accountId?: string,
  includeInactive: boolean = false
): Promise<IScheduledItem[]> {
  try {
    const filter: Record<string, any> = {};

    if (accountId) {
      if (!Types.ObjectId.isValid(accountId)) {
        throw createAppError('INVALID_ID', 'Invalid account ID format', 400);
      }
      filter.accountId = new Types.ObjectId(accountId);
    }

    if (!includeInactive) {
      filter.isActive = true;
    }

    return await ScheduledItem.find(filter)
      .sort({ nextOccurrence: 1 })
      .lean();
  } catch (error) {
    logger.error('Failed to list scheduled items', error);
    throw error;
  }
}

/**
 * Create a new scheduled item (recurring bill, income, or transfer).
 */
export async function createScheduledItem(
  input: CreateScheduledItemInput
): Promise<IScheduledItem> {
  try {
    // Verify account exists
    const account = await Account.findById(input.accountId);
    if (!account) {
      throw createAppError('NOT_FOUND', 'Account not found', 404);
    }

    // Verify project exists if provided
    if (input.projectId) {
      const Project = require('../models/project.model').Project;
      const project = await Project.findById(input.projectId);
      if (!project) {
        throw createAppError('NOT_FOUND', 'Project not found', 404);
      }
    }

    const scheduledItem = new ScheduledItem({
      ...input,
      accountId: new Types.ObjectId(input.accountId),
      projectId: input.projectId ? new Types.ObjectId(input.projectId) : undefined,
    });

    await scheduledItem.save();
    logger.info(`Scheduled item created: ${scheduledItem._id}`);
    return scheduledItem.toObject();
  } catch (error) {
    logger.error('Failed to create scheduled item', error);
    throw error;
  }
}

/**
 * Update a scheduled item.
 */
export async function updateScheduledItem(
  scheduledItemId: string,
  input: UpdateScheduledItemInput
): Promise<IScheduledItem> {
  if (!Types.ObjectId.isValid(scheduledItemId)) {
    throw createAppError('INVALID_ID', 'Invalid scheduled item ID format', 400);
  }

  try {
    // Verify project exists if provided in update
    if (input.projectId) {
      const Project = require('../models/project.model').Project;
      const project = await Project.findById(input.projectId);
      if (!project) {
        throw createAppError('NOT_FOUND', 'Project not found', 404);
      }
    }

    const updateData: any = { ...input };
    if (input.projectId) {
      updateData.projectId = new Types.ObjectId(input.projectId);
    }

    const scheduledItem = await ScheduledItem.findByIdAndUpdate(
      scheduledItemId,
      updateData,
      { new: true, runValidators: true }
    ).lean();

    if (!scheduledItem) {
      throw createAppError('NOT_FOUND', 'Scheduled item not found', 404);
    }

    logger.info(`Scheduled item updated: ${scheduledItemId}`);
    return scheduledItem;
  } catch (error) {
    logger.error(`Failed to update scheduled item ${scheduledItemId}`, error);
    throw error;
  }
}

/**
 * Delete a scheduled item.
 */
export async function deleteScheduledItem(scheduledItemId: string): Promise<void> {
  if (!Types.ObjectId.isValid(scheduledItemId)) {
    throw createAppError('INVALID_ID', 'Invalid scheduled item ID format', 400);
  }

  try {
    const result = await ScheduledItem.findByIdAndDelete(scheduledItemId);
    if (!result) {
      throw createAppError('NOT_FOUND', 'Scheduled item not found', 404);
    }

    logger.info(`Scheduled item deleted: ${scheduledItemId}`);
  } catch (error) {
    logger.error(`Failed to delete scheduled item ${scheduledItemId}`, error);
    throw error;
  }
}

/**
 * Calculate the next occurrence date for a scheduled item based on recurrence pattern.
 * Used to advance nextOccurrence after a payment is recorded.
 */
export function calculateNextOccurrence(
  current: Date,
  recurrence: string
): Date {
  const next = new Date(current);

  switch (recurrence) {
    case 'once':
      // No next occurrence
      return new Date(0);
    case 'daily':
      next.setUTCDate(next.getUTCDate() + 1);
      break;
    case 'weekly':
      next.setUTCDate(next.getUTCDate() + 7);
      break;
    case 'biweekly':
      next.setUTCDate(next.getUTCDate() + 14);
      break;
    case 'monthly':
      next.setUTCMonth(next.getUTCMonth() + 1);
      break;
    case 'quarterly':
      next.setUTCMonth(next.getUTCMonth() + 3);
      break;
    case 'yearly':
      next.setUTCFullYear(next.getUTCFullYear() + 1);
      break;
    default:
      logger.warn(`Unknown recurrence pattern: ${recurrence}`);
  }

  return next;
}

/**
 * Project account balance across future dates.
 * Starts from account's current balance, adds/subtracts scheduled items within date range.
 *
 * Returns daily balance projections up to `daysAhead`.
 *
 * BALANCE CALCULATION:
 * - Base: current account balance
 * - For each day in projection:
 *   - Find all scheduled items due that day
 *   - If type='income': add amount
 *   - If type='bill' or type='expense': subtract amount
 *   - If type='transfer': net is zero (income on one side, expense on other)
 *
 * @param accountId Account to project
 * @param daysAhead Number of days to project (default 90)
 * @returns Array of {date, projectedBalance} for each day with changes
 */
export async function projectBalance(
  accountId: string,
  daysAhead: number = 90
): Promise<
  Array<{
    date: Date;
    projectedBalance: number;
    items: Array<{ description: string; amount: number; type: string }>;
  }>
> {
  if (!Types.ObjectId.isValid(accountId)) {
    throw createAppError('INVALID_ID', 'Invalid account ID format', 400);
  }

  if (daysAhead < 1 || daysAhead > 365) {
    throw createAppError(
      'INVALID_RANGE',
      'Projection range must be between 1 and 365 days',
      400
    );
  }

  try {
    // Get current account balance
    const account = await Account.findById(accountId);
    if (!account) {
      throw createAppError('NOT_FOUND', 'Account not found', 404);
    }

    // Get all active scheduled items for this account
    const scheduledItems = await ScheduledItem.find({
      accountId: new Types.ObjectId(accountId),
      isActive: true,
    }).lean();

    if (scheduledItems.length === 0) {
      return [];
    }

    // Build projection map
    const projectionMap = new Map<
      string, // ISO date string (YYYY-MM-DD)
      { balance: number; items: Array<{ description: string; amount: number; type: string }> }
    >();

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    let currentBalance = account.currentBalance;

    // Iterate through each day
    for (let day = 0; day <= daysAhead; day++) {
      const checkDate = new Date(today);
      checkDate.setUTCDate(checkDate.getUTCDate() + day);
      const dateKey = checkDate.toISOString().split('T')[0];

      const dayItems: Array<{ description: string; amount: number; type: string }> = [];
      let dayNetChange = 0;

      // Check each scheduled item for occurrences on this day
      for (const item of scheduledItems) {
        // Check if item has started
        if (item.startDate > checkDate) {
          continue;
        }

        // Check if item has ended
        if (item.endDate && item.endDate < checkDate) {
          continue;
        }

        // Check if this day is an occurrence date
        if (isScheduledForDate(item, checkDate)) {
          const sign = item.type === 'income' ? 1 : item.type === 'bill' ? -1 : 0;
          dayNetChange += sign * item.amount;

          dayItems.push({
            description: item.description,
            amount: item.amount,
            type: item.type,
          });
        }
      }

      currentBalance += dayNetChange;

      if (dayNetChange !== 0) {
        projectionMap.set(dateKey, {
          balance: currentBalance,
          items: dayItems,
        });
      }
    }

    // Convert map to sorted array
    const result = Array.from(projectionMap.entries())
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([dateStr, data]) => ({
        date: new Date(`${dateStr}T00:00:00Z`),
        projectedBalance: data.balance,
        items: data.items,
      }));

    logger.info(`Balance projected for account ${accountId} over ${daysAhead} days`);
    return result;
  } catch (error) {
    logger.error(`Failed to project balance for account ${accountId}`, error);
    throw error;
  }
}

/**
 * Check if a scheduled item occurs on a specific date.
 * Handles all recurrence patterns.
 */
function isScheduledForDate(item: IScheduledItem, date: Date): boolean {
  if (item.startDate > date) {
    return false;
  }

  if (item.endDate && item.endDate < date) {
    return false;
  }

  const start = new Date(item.startDate);
  start.setUTCHours(0, 0, 0, 0);

  const checkDate = new Date(date);
  checkDate.setUTCHours(0, 0, 0, 0);

  const daysDiff = Math.floor((checkDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  if (daysDiff < 0) {
    return false;
  }

  if (item.recurrence === 'once') {
    return daysDiff === 0;
  }

  if (item.recurrence === 'daily') {
    return true;
  }

  if (item.recurrence === 'weekly') {
    return daysDiff % 7 === 0;
  }

  if (item.recurrence === 'biweekly') {
    return daysDiff % 14 === 0;
  }

  if (item.recurrence === 'monthly') {
    return start.getUTCDate() === checkDate.getUTCDate() &&
      start.getUTCMonth() !== checkDate.getUTCMonth()
      ? false
      : start.getUTCDate() === checkDate.getUTCDate();
  }

  if (item.recurrence === 'quarterly') {
    const monthDiff =
      (checkDate.getUTCFullYear() - start.getUTCFullYear()) * 12 +
      (checkDate.getUTCMonth() - start.getUTCMonth());
    return monthDiff % 3 === 0 && start.getUTCDate() === checkDate.getUTCDate();
  }

  if (item.recurrence === 'yearly') {
    return (
      start.getUTCMonth() === checkDate.getUTCMonth() &&
      start.getUTCDate() === checkDate.getUTCDate()
    );
  }

  return false;
}

/**
 * Generate monthly category spending report.
 * Aggregates transactions by category for a specific month.
 *
 * Returns categories sorted by total spend (highest to lowest).
 */
export async function getMonthlyCategories(month: string): Promise<
  Array<{
    category: string;
    income: number;
    expense: number;
    net: number;
  }>
> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw createAppError('INVALID_MONTH', 'Month must be in YYYY-MM format', 400);
  }

  try {
    const startDate = getMonthStart(new Date(`${month}-01T00:00:00Z`));
    const endDate = getMonthEnd(new Date(`${month}-01T00:00:00Z`));

    const result = await Transaction.aggregate([
      {
        $match: {
          occurredAt: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      {
        $group: {
          _id: '$category',
          income: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0],
            },
          },
          expense: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0],
            },
          },
        },
      },
      {
        $project: {
          category: '$_id',
          _id: 0,
          income: 1,
          expense: 1,
          net: { $subtract: ['$income', '$expense'] },
        },
      },
      {
        $sort: { expense: -1 },
      },
    ]);

    logger.info(`Monthly categories report generated for ${month}`);
    return result;
  } catch (error) {
    logger.error(`Failed to generate monthly categories report for ${month}`, error);
    throw error;
  }
}

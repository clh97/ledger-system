/**
 * Transaction service layer.
 * Handles business logic for transaction operations and filtering.
 */

import { Types } from 'mongoose';
import {
  Transaction,
  ITransaction,
  CreateTransactionInput,
  UpdateTransactionInput,
} from '../models/transaction.model';
import { Account } from '../models/account';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { updateCurrentBalance } from './accountService';
import { updateProjectMetrics } from './projectService';

/**
 * Query options for filtering transactions.
 */
export interface TransactionQuery {
  accountId?: string;
  category?: string;
  projectId?: string;
  startDate?: Date;
  endDate?: Date;
  type?: string;
}

/**
 * Pagination options.
 */
export interface PaginationOptions {
  page?: number;
  limit?: number;
}

/**
 * List transactions with optional filtering and pagination.
 */
export async function listTransactions(
  query: TransactionQuery,
  pagination: PaginationOptions = {}
): Promise<{ transactions: ITransaction[]; total: number }> {
  try {
    const filter: Record<string, any> = {};

    // Build MongoDB filter
    if (query.accountId) {
      if (!Types.ObjectId.isValid(query.accountId)) {
        throw createAppError('INVALID_ID', 'Invalid account ID format', 400);
      }
      filter.accountId = new Types.ObjectId(query.accountId);
    }

    if (query.category) {
      filter.category = query.category;
    }

    if (query.type) {
      filter.type = query.type;
    }

    if (query.projectId) {
      if (!Types.ObjectId.isValid(query.projectId)) {
        throw createAppError('INVALID_ID', 'Invalid project ID format', 400);
      }
      filter.projectId = new Types.ObjectId(query.projectId);
    }

    // Date range filtering
    if (query.startDate || query.endDate) {
      filter.occurredAt = {};
      if (query.startDate) {
        filter.occurredAt.$gte = query.startDate;
      }
      if (query.endDate) {
        filter.occurredAt.$lte = query.endDate;
      }
    }

    // Pagination
    const page = pagination.page || 1;
    const limit = pagination.limit || 50;
    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ occurredAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    return { transactions, total };
  } catch (error) {
    logger.error('Failed to list transactions', error);
    throw error;
  }
}

/**
 * Get a single transaction by ID.
 * Throws if not found.
 */
export async function getTransaction(transactionId: string): Promise<ITransaction> {
  if (!Types.ObjectId.isValid(transactionId)) {
    throw createAppError('INVALID_ID', 'Invalid transaction ID format', 400);
  }

  try {
    const transaction = await Transaction.findById(transactionId).lean();
    if (!transaction) {
      throw createAppError('NOT_FOUND', 'Transaction not found', 404);
    }
    return transaction;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Transaction not found')) {
      throw error;
    }
    logger.error(`Failed to get transaction ${transactionId}`, error);
    throw error;
  }
}

/**
 * Create a new transaction.
 * Updates the account's cached current balance.
 */
export async function createTransaction(input: CreateTransactionInput): Promise<ITransaction> {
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

    // Create transaction with proper ObjectIds
    const transaction = new Transaction({
      ...input,
      accountId: new Types.ObjectId(input.accountId),
      projectId: input.projectId ? new Types.ObjectId(input.projectId) : undefined,
    });

    await transaction.save();
    logger.info(`Transaction created: ${transaction._id}`);

    // Update account's cached balance asynchronously
    await updateCurrentBalance(input.accountId);

    if (input.projectId) {
      await updateProjectMetrics(input.projectId);
    }

    return transaction.toObject();
  } catch (error) {
    logger.error('Failed to create transaction', error);
    throw error;
  }
}

/**
 * Update a transaction by ID.
 * Throws if not found.
 * Updates the related account's cached balance.
 */
export async function updateTransaction(
  transactionId: string,
  input: UpdateTransactionInput
): Promise<ITransaction> {
  if (!Types.ObjectId.isValid(transactionId)) {
    throw createAppError('INVALID_ID', 'Invalid transaction ID format', 400);
  }

  try {
    // Fetch original transaction to get accountId
    const originalTransaction = await Transaction.findById(transactionId);
    if (!originalTransaction) {
      throw createAppError('NOT_FOUND', 'Transaction not found', 404);
    }

    // Verify project exists if provided in update
    if (input.projectId) {
      const Project = require('../models/project.model').Project;
      const project = await Project.findById(input.projectId);
      if (!project) {
        throw createAppError('NOT_FOUND', 'Project not found', 404);
      }
    }

    // Build update object with proper ObjectIds
    const updateData: any = { ...input };
    if (input.projectId) {
      updateData.projectId = new Types.ObjectId(input.projectId);
    }

    const transaction = await Transaction.findByIdAndUpdate(transactionId, updateData, {
      new: true,
      runValidators: true,
    }).lean();

    if (!transaction) {
      throw createAppError('NOT_FOUND', 'Transaction not found', 404);
    }

    logger.info(`Transaction updated: ${transactionId}`);

    // Update account's cached balance
    await updateCurrentBalance(originalTransaction.accountId.toString());

    const originalProjectId = originalTransaction.projectId?.toString();
    const updatedProjectId = input.projectId ?? originalProjectId;

    if (originalProjectId && originalProjectId !== updatedProjectId) {
      await updateProjectMetrics(originalProjectId);
    }

    if (updatedProjectId) {
      await updateProjectMetrics(updatedProjectId);
    }

    return transaction;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Transaction not found')) {
      throw error;
    }
    logger.error(`Failed to update transaction ${transactionId}`, error);
    throw error;
  }
}

/**
 * Delete a transaction by ID.
 * Throws if not found.
 * Updates the related account's cached balance.
 */
export async function deleteTransaction(transactionId: string): Promise<void> {
  if (!Types.ObjectId.isValid(transactionId)) {
    throw createAppError('INVALID_ID', 'Invalid transaction ID format', 400);
  }

  try {
    const transaction = await Transaction.findByIdAndDelete(transactionId);
    if (!transaction) {
      throw createAppError('NOT_FOUND', 'Transaction not found', 404);
    }

    logger.info(`Transaction deleted: ${transactionId}`);

    // Update account's cached balance
    await updateCurrentBalance(transaction.accountId.toString());

    if (transaction.projectId) {
      await updateProjectMetrics(transaction.projectId.toString());
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('Transaction not found')) {
      throw error;
    }
    logger.error(`Failed to delete transaction ${transactionId}`, error);
    throw error;
  }
}

/**
 * Account service layer.
 * Handles business logic for account operations, including balance calculations.
 */

import { Types } from 'mongoose';
import { Account, IAccount, CreateAccountInput, UpdateAccountInput } from '../models/account';
import { Transaction } from '../models/transaction.model';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

/**
 * List all accounts.
 */
export async function listAccounts(): Promise<IAccount[]> {
  try {
    return await Account.find({ isActive: true }).lean();
  } catch (error) {
    logger.error('Failed to list accounts', error);
    throw error;
  }
}

/**
 * Get a single account by ID.
 * Throws if not found.
 */
export async function getAccount(accountId: string): Promise<IAccount> {
  if (!Types.ObjectId.isValid(accountId)) {
    throw createAppError('INVALID_ID', 'Invalid account ID format', 400);
  }

  try {
    const account = await Account.findById(accountId).lean();
    if (!account) {
      throw createAppError('NOT_FOUND', 'Account not found', 404);
    }
    return account;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Account not found')) {
      throw error;
    }
    logger.error(`Failed to get account ${accountId}`, error);
    throw error;
  }
}

/**
 * Create a new account.
 * Sets opening balance and initializes current balance.
 */
export async function createAccount(input: CreateAccountInput): Promise<IAccount> {
  try {
    const account = new Account({
      ...input,
      currentBalance: input.openingBalance, // Initialize with opening balance
    });

    await account.save();
    logger.info(`Account created: ${account._id}`);
    return account.toObject();
  } catch (error) {
    logger.error('Failed to create account', error);
    throw error;
  }
}

/**
 * Update an account by ID.
 * Throws if not found.
 */
export async function updateAccount(
  accountId: string,
  input: UpdateAccountInput
): Promise<IAccount> {
  if (!Types.ObjectId.isValid(accountId)) {
    throw createAppError('INVALID_ID', 'Invalid account ID format', 400);
  }

  try {
    const account = await Account.findByIdAndUpdate(accountId, input, {
      new: true,
      runValidators: true,
    }).lean();

    if (!account) {
      throw createAppError('NOT_FOUND', 'Account not found', 404);
    }

    logger.info(`Account updated: ${accountId}`);
    return account;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Account not found')) {
      throw error;
    }
    logger.error(`Failed to update account ${accountId}`, error);
    throw error;
  }
}

/**
 * Delete an account by ID (soft delete).
 * Throws if not found.
 */
export async function deleteAccount(accountId: string): Promise<void> {
  if (!Types.ObjectId.isValid(accountId)) {
    throw createAppError('INVALID_ID', 'Invalid account ID format', 400);
  }

  try {
    // Check if there are active transactions
    const transactionCount = await Transaction.countDocuments({
      accountId: new Types.ObjectId(accountId),
    });

    if (transactionCount > 0) {
      throw createAppError(
        'ACCOUNT_HAS_TRANSACTIONS',
        'Cannot delete account with active transactions',
        409
      );
    }

    const result = await Account.findByIdAndUpdate(
      accountId,
      { isActive: false },
      { new: true }
    );

    if (!result) {
      throw createAppError('NOT_FOUND', 'Account not found', 404);
    }

    logger.info(`Account deleted (soft): ${accountId}`);
  } catch (error) {
    if (error instanceof Error && error.message.includes('Account not found')) {
      throw error;
    }
    logger.error(`Failed to delete account ${accountId}`, error);
    throw error;
  }
}

/**
 * Calculate account balance at a specific point in time.
 * Deterministic calculation: opening balance + sum of all transactions up to `at`.
 * If `at` is not provided, returns real-time balance.
 */
export async function getAccountBalance(
  accountId: string,
  at?: Date
): Promise<{ accountId: string; balance: number; asOf: Date }> {
  if (!Types.ObjectId.isValid(accountId)) {
    throw createAppError('INVALID_ID', 'Invalid account ID format', 400);
  }

  try {
    // Fetch account to get opening balance
    const account = await Account.findById(accountId).lean();
    if (!account) {
      throw createAppError('NOT_FOUND', 'Account not found', 404);
    }

    let balance = account.openingBalance;
    const asOf = at || new Date();

    // Sum all transactions up to the specified time
    const result = await Transaction.aggregate([
      {
        $match: {
          accountId: new Types.ObjectId(accountId),
          occurredAt: { $lte: asOf },
        },
      },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0],
            },
          },
          totalExpense: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0],
            },
          },
        },
      },
    ]);

    if (result.length > 0 && result[0].totalIncome + result[0].totalExpense > 0) {
      balance += result[0].totalIncome - result[0].totalExpense;
    }

    logger.info(
      `Balance calculated for account ${accountId}`,
      `${balance} cents as of ${asOf.toISOString()}`
    );

    return {
      accountId,
      balance,
      asOf,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('Account not found')) {
      throw error;
    }
    logger.error(`Failed to calculate balance for account ${accountId}`, error);
    throw error;
  }
}

/**
 * Update cached current balance for an account.
 * Called after transaction changes.
 */
export async function updateCurrentBalance(accountId: string): Promise<void> {
  try {
    const balanceResult = await getAccountBalance(accountId);
    await Account.findByIdAndUpdate(accountId, { currentBalance: balanceResult.balance });
  } catch (error) {
    logger.error(`Failed to update current balance for account ${accountId}`, error);
    // Don't throw - this is a cache update, not critical
  }
}

/**
 * Project service layer.
 * Handles business logic for project operations, including spend tracking and category breakdown.
 */

import { Types } from 'mongoose';
import { Project, IProject, CreateProjectInput, UpdateProjectInput } from '../models/project.model';
import { Transaction, ITransaction, TRANSACTION_CATEGORIES, TransactionCategory } from '../models/transaction.model';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

/**
 * Project details with aggregated spend and category breakdown.
 */
export interface ProjectDetails {
  _id: Types.ObjectId;
  name: string;
  description?: string;
  budget?: number;
  currentSpend: number;
  status: string;
  startDate: Date;
  endDate?: Date;
  notes?: string;
  transactionCount?: number;
  createdAt: Date;
  updatedAt: Date;
  categoryBreakdown: {
    category: TransactionCategory;
    amount: number; // in cents
    count: number;
  }[];
  linkedTransactions: ITransaction[];
}

/**
 * List all projects.
 */
export async function listProjects(): Promise<IProject[]> {
  try {
    const projects = await Project.find().lean().sort({ startDate: -1 });

    if (projects.length === 0) {
      return projects;
    }

    const projectIds = projects.map((project) => project._id);
    const metrics = await Transaction.aggregate<{
      _id: Types.ObjectId;
      currentSpend: number;
      transactionCount: number;
    }>([
      { $match: { projectId: { $in: projectIds } } },
      {
        $group: {
          _id: '$projectId',
          currentSpend: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0],
            },
          },
          transactionCount: { $sum: 1 },
        },
      },
    ]);

    const metricsByProjectId = new Map(
      metrics.map((metric) => [
        metric._id.toString(),
        {
          currentSpend: metric.currentSpend,
          transactionCount: metric.transactionCount,
        },
      ])
    );

    for (const project of projects) {
      const metric = metricsByProjectId.get(project._id.toString());
      if (!metric) {
        project.currentSpend = 0;
        project.transactionCount = 0;
        continue;
      }

      project.currentSpend = metric.currentSpend;
      project.transactionCount = metric.transactionCount;
    }

    return projects;
  } catch (error) {
    logger.error('Failed to list projects', error);
    throw error;
  }
}

/**
 * Get a single project by ID with aggregated spend and category breakdown.
 * Throws if not found.
 */
export async function getProject(projectId: string): Promise<ProjectDetails> {
  if (!Types.ObjectId.isValid(projectId)) {
    throw createAppError('INVALID_ID', 'Invalid project ID format', 400);
  }

  try {
    const project = await Project.findById(projectId).lean();
    if (!project) {
      throw createAppError('NOT_FOUND', 'Project not found', 404);
    }

    // Fetch all transactions linked to this project
    const transactions = await Transaction.find({ projectId: new Types.ObjectId(projectId) })
      .lean()
      .sort({ occurredAt: -1 });

    // Calculate category breakdown
    const categoryMap = new Map<
      TransactionCategory,
      { amount: number; count: number }
    >();

    for (const tx of transactions) {
      const existing = categoryMap.get(tx.category) || { amount: 0, count: 0 };
      // For category breakdown, include all transaction types (income is positive, expense is positive)
      // but only sum expenses toward project spend
      if (tx.type === 'expense') {
        existing.amount += tx.amount;
      }
      existing.count += 1;
      categoryMap.set(tx.category, existing);
    }

    const categoryBreakdown = Array.from(categoryMap.entries())
      .map(([category, { amount, count }]) => ({
        category,
        amount,
        count,
      }))
      .sort((a, b) => b.amount - a.amount); // Sort by amount descending

    const result: ProjectDetails = {
      ...project,
      categoryBreakdown,
      linkedTransactions: transactions,
    };

    return result;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Project not found')) {
      throw error;
    }
    logger.error(`Failed to get project ${projectId}`, error);
    throw error;
  }
}

/**
 * Create a new project.
 */
export async function createProject(input: CreateProjectInput): Promise<IProject> {
  try {
    const project = new Project({
      ...input,
      currentSpend: 0,
      transactionCount: 0,
    });

    await project.save();
    logger.info(`Project created: ${project._id}`);
    return project.toObject();
  } catch (error) {
    logger.error('Failed to create project', error);
    throw error;
  }
}

/**
 * Update a project by ID.
 * Throws if not found.
 */
export async function updateProject(
  projectId: string,
  input: UpdateProjectInput
): Promise<IProject> {
  if (!Types.ObjectId.isValid(projectId)) {
    throw createAppError('INVALID_ID', 'Invalid project ID format', 400);
  }

  try {
    const project = await Project.findByIdAndUpdate(projectId, input, {
      new: true,
      runValidators: true,
    }).lean();

    if (!project) {
      throw createAppError('NOT_FOUND', 'Project not found', 404);
    }

    logger.info(`Project updated: ${projectId}`);
    return project;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Project not found')) {
      throw error;
    }
    logger.error(`Failed to update project ${projectId}`, error);
    throw error;
  }
}

/**
 * Delete a project by ID.
 * Throws if not found.
 */
export async function deleteProject(projectId: string): Promise<void> {
  if (!Types.ObjectId.isValid(projectId)) {
    throw createAppError('INVALID_ID', 'Invalid project ID format', 400);
  }

  try {
    // Check if project has linked transactions
    const transactionCount = await Transaction.countDocuments({
      projectId: new Types.ObjectId(projectId),
    });

    if (transactionCount > 0) {
      throw createAppError(
        'PROJECT_HAS_TRANSACTIONS',
        `Cannot delete project with ${transactionCount} linked transaction(s)`,
        409
      );
    }

    const result = await Project.findByIdAndDelete(projectId);

    if (!result) {
      throw createAppError('NOT_FOUND', 'Project not found', 404);
    }

    logger.info(`Project deleted: ${projectId}`);
  } catch (error) {
    if (error instanceof Error && error.message.includes('Project not found')) {
      throw error;
    }
    logger.error(`Failed to delete project ${projectId}`, error);
    throw error;
  }
}

/**
 * Update project spend and transaction count based on linked transactions.
 * Called after transactions are added/modified/deleted.
 */
export async function updateProjectMetrics(projectId: string): Promise<void> {
  try {
    const transactions = await Transaction.find({
      projectId: new Types.ObjectId(projectId),
    });

    // Sum only expense transactions toward currentSpend
    const totalSpend = transactions
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + tx.amount, 0);

    await Project.findByIdAndUpdate(projectId, {
      currentSpend: totalSpend,
      transactionCount: transactions.length,
    });

    logger.info(`Project metrics updated: ${projectId}`);
  } catch (error) {
    logger.error(`Failed to update project metrics for ${projectId}`, error);
    // Don't throw; this is a secondary operation
  }
}

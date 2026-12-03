/**
 * Configuration management for the Personal Ledger API.
 * Loads environment variables with sensible defaults.
 */

export const config = {
  // Server configuration
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database configuration
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/ledger-estateably',

  // LLM configuration (optional)
  llmApiKey: process.env.LLM_API_KEY || '',
  llmProvider: process.env.LLM_PROVIDER || 'openai', // 'openai' or 'anthropic'

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
};

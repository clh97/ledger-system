/**
 * Centralized logging utility for consistent, structured logging.
 * Supports multiple log levels: error, warn, info, debug.
 */

import { config } from '../config';

type LogLevel = 'error' | 'warn' | 'info' | 'debug';

const LogLevelPriority: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const currentLogLevel = config.logLevel as LogLevel;
const currentPriority = LogLevelPriority[currentLogLevel] || 2;

function formatTimestamp(): string {
  return new Date().toISOString();
}

function shouldLog(level: LogLevel): boolean {
  return LogLevelPriority[level] <= currentPriority;
}

function formatLog(level: LogLevel, message: string, data?: unknown): string {
  const timestamp = formatTimestamp();
  const dataStr = data ? ` ${JSON.stringify(data)}` : '';
  return `[${timestamp}] [${level.toUpperCase()}] ${message}${dataStr}`;
}

export const logger = {
  error: (message: string, error?: unknown): void => {
    if (shouldLog('error')) {
      console.error(formatLog('error', message, error));
    }
  },

  warn: (message: string, data?: unknown): void => {
    if (shouldLog('warn')) {
      console.warn(formatLog('warn', message, data));
    }
  },

  info: (message: string, data?: unknown): void => {
    if (shouldLog('info')) {
      console.log(formatLog('info', message, data));
    }
  },

  debug: (message: string, data?: unknown): void => {
    if (shouldLog('debug')) {
      console.log(formatLog('debug', message, data));
    }
  },
};

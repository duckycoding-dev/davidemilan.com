import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

import { DOMAIN_ERROR_MAP, DomainError } from './domain-errors';
import type { AppEnv } from '@/server/types/env';
import type { ApiErrorResponse } from '@/shared/errors';

export interface ErrorHandlerOptions {
  logError?: (error: Error, path: string) => void;
}

function defaultLogError(error: Error, path: string): void {
  console.error(`[error] ${path}:`, error);
}

function isContentfulStatus(status: number): status is ContentfulStatusCode {
  return status >= 400 && status <= 599;
}

export function createErrorHandler(options: ErrorHandlerOptions = {}): ErrorHandler<AppEnv> {
  const logError = options.logError ?? defaultLogError;

  return function errorHandler(error, c) {
    const isDevelopment = c.env?.APP_ENV === 'development';

    if (error instanceof DomainError) {
      const spec = DOMAIN_ERROR_MAP[error.code];
      const exposeDetails = isDevelopment || error.showToClient;

      if (spec.status >= 500) {
        logError(error, c.req.path);
      }

      const payload: ApiErrorResponse = {
        error: {
          code: error.code,
          message: exposeDetails ? error.message : spec.defaultMessage,
          ...(exposeDetails && error.details !== undefined ? { details: error.details } : {}),
        },
      };

      return c.json(payload, spec.status);
    }

    if (error instanceof HTTPException) {
      const status: ContentfulStatusCode = isContentfulStatus(error.status) ? error.status : 500;

      if (status >= 500) {
        logError(error, c.req.path);
      }

      const payload: ApiErrorResponse = {
        error: {
          code: 'HTTP_ERROR',
          message:
            status >= 500 && !isDevelopment
              ? 'Internal Server Error'
              : error.message || 'Request failed',
        },
      };

      return c.json(payload, status);
    }

    logError(error, c.req.path);

    const payload: ApiErrorResponse = {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: isDevelopment ? error.message : 'Internal Server Error',
      },
    };

    return c.json(payload, 500);
  };
}

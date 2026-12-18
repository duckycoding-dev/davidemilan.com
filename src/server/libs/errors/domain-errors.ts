import type { ContentfulStatusCode } from 'hono/utils/http-status';

import type { DomainErrorCode } from '@/shared/errors';

export interface DomainErrorOptions {
  message?: string;
  showToClient?: boolean;
  details?: unknown;
  cause?: unknown;
}

export interface HttpErrorSpec {
  status: ContentfulStatusCode;
  defaultMessage: string;
}

/**
 * Compile-time exhaustive mapping from every DomainErrorCode to its HTTP response spec.
 * Adding a new DomainErrorCode without updating this table fails TypeScript compilation.
 */
export const DOMAIN_ERROR_MAP: Record<DomainErrorCode, HttpErrorSpec> = {
  NOT_FOUND: {
    status: 404,
    defaultMessage: 'Resource not found',
  },
  BAD_REQUEST: {
    status: 400,
    defaultMessage: 'Bad request',
  },
  VALIDATION_ERROR: {
    status: 400,
    defaultMessage: 'Validation failed',
  },
  UNAUTHORIZED: {
    status: 401,
    defaultMessage: 'Authentication required',
  },
  FORBIDDEN: {
    status: 403,
    defaultMessage: 'Forbidden',
  },
  CONFLICT: {
    status: 409,
    defaultMessage: 'Resource conflict',
  },
  PAYLOAD_TOO_LARGE: {
    status: 413,
    defaultMessage: 'Payload too large',
  },
  UNSUPPORTED_MEDIA_TYPE: {
    status: 415,
    defaultMessage: 'Unsupported media type',
  },
  REPOSITORY_VALIDATION_ERROR: {
    status: 500,
    defaultMessage: 'Internal Server Error',
  },
  EXTERNAL_SERVICE_ERROR: {
    status: 502,
    defaultMessage: 'Upstream service error',
  },
};

export abstract class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly showToClient: boolean;
  readonly details: unknown;

  constructor(code: DomainErrorCode, defaultMessage: string, options: DomainErrorOptions = {}) {
    super(options.message ?? defaultMessage, { cause: options.cause });
    this.name = new.target.name;
    this.code = code;
    this.showToClient = options.showToClient ?? false;
    this.details = options.details;
  }
}

export class EntityNotFoundError extends DomainError {
  readonly entity: string;
  readonly identifier: string;

  constructor(entity: string, identifier: string, options: DomainErrorOptions = {}) {
    super('NOT_FOUND', `${entity} "${identifier}" was not found`, options);
    this.entity = entity;
    this.identifier = identifier;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, options: DomainErrorOptions = {}) {
    super('VALIDATION_ERROR', message, { showToClient: true, ...options });
  }
}

export class AuthenticationError extends DomainError {
  constructor(message = 'Authentication required', options: DomainErrorOptions = {}) {
    super('UNAUTHORIZED', message, options);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Access denied', options: DomainErrorOptions = {}) {
    super('FORBIDDEN', message, options);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, options: DomainErrorOptions = {}) {
    super('CONFLICT', message, options);
  }
}

export class PayloadTooLargeError extends DomainError {
  constructor(message = 'Payload exceeds allowed limit', options: DomainErrorOptions = {}) {
    super('PAYLOAD_TOO_LARGE', message, { showToClient: true, ...options });
  }
}

export class UnsupportedMediaTypeError extends DomainError {
  constructor(message = 'Unsupported media type', options: DomainErrorOptions = {}) {
    super('UNSUPPORTED_MEDIA_TYPE', message, { showToClient: true, ...options });
  }
}

export class RepositoryValidationError extends DomainError {
  constructor(entity: string, options: DomainErrorOptions = {}) {
    super('REPOSITORY_VALIDATION_ERROR', `Invalid persisted ${entity} record`, {
      ...options,
      showToClient: false,
    });
  }
}

export class ExternalServiceError extends DomainError {
  readonly provider: string;

  constructor(provider: string, options: DomainErrorOptions = {}) {
    super('EXTERNAL_SERVICE_ERROR', `External service "${provider}" request failed`, options);
    this.provider = provider;
  }
}

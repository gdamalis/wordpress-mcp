import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';

const VALID_POST_STATUSES = ['publish', 'draft', 'pending', 'private', 'future'] as const;
const VALID_COMMENT_STATUSES = ['approved', 'hold', 'spam', 'trash'] as const;

export function validateString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be a string`);
  }
  return value;
}

export function validateOptionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  return validateString(value, field);
}

export function validateNumber(value: unknown, field: string): number {
  if (typeof value !== 'number') {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be a number`);
  }
  return value;
}

export function validateOptionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  return validateNumber(value, field);
}

export function validateBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be a boolean`);
  }
  return value;
}

export function validateOptionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined || value === null) return undefined;
  return validateBoolean(value, field);
}

export function validateNumberArray(value: unknown, field: string): number[] {
  if (!Array.isArray(value) || !value.every(item => typeof item === 'number')) {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be an array of numbers`);
  }
  return value;
}

export function validateOptionalNumberArray(value: unknown, field: string): number[] | undefined {
  if (value === undefined || value === null) return undefined;
  return validateNumberArray(value, field);
}

export function validatePostStatus(value: unknown): string {
  const status = validateString(value, 'status');
  if (!VALID_POST_STATUSES.includes(status as (typeof VALID_POST_STATUSES)[number])) {
    throw new McpError(
      ErrorCode.InvalidParams,
      `status must be one of: ${VALID_POST_STATUSES.join(', ')}`
    );
  }
  return status;
}

export function validateOptionalPostStatus(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  return validatePostStatus(value);
}

export function validateCommentStatus(value: unknown): string {
  const status = validateString(value, 'status');
  if (!VALID_COMMENT_STATUSES.includes(status as (typeof VALID_COMMENT_STATUSES)[number])) {
    throw new McpError(
      ErrorCode.InvalidParams,
      `status must be one of: ${VALID_COMMENT_STATUSES.join(', ')}`
    );
  }
  return status;
}

export function validateUrl(value: unknown, field: string): string {
  const url = validateString(value, field);
  try {
    new URL(url);
  } catch {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be a valid URL`);
  }
  return url;
}

export function validateId(value: unknown, field: string): number {
  const id = validateNumber(value, field);
  if (!Number.isInteger(id) || id < 1) {
    throw new McpError(ErrorCode.InvalidParams, `${field} must be a positive integer`);
  }
  return id;
}

export function validateOptionalId(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  return validateId(value, field);
}

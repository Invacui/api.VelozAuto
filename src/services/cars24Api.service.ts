/**
 * @file cars24Api.service.ts
 * @description Cars24 provider service inside the ACL. Uses native fetch()
 *              with static frontend-style headers, timeout, structured error
 *              mapping and retries for transient failures.
 * @module Services
 * @author VehicleMarket Backend
 */

import crypto from 'crypto';
import envConfig from '../config/environment';
import {
  buildCars24VehicleNumberPath,
  CARS24_BASE_URL,
  CARS24_DEFAULT_TIMEOUT_MS,
  CARS24_MAX_RETRIES,
  CARS24_RETRY_DELAY_MS,
  getCars24Headers,
  normalizeCars24RegistrationNumber,
} from '../constants/cars24.constants';
import logger from '../logger/index';
import { Cars24ErrorResponse, Cars24VehicleNumberResponse } from './cars24/raw.types';

export type Cars24ErrorCode =
  | 'AUTH_FAILED'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'NOT_CONFIGURED';

export class Cars24ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: Cars24ErrorCode;
  public readonly isRetryable: boolean;
  public readonly isAuthError: boolean;
  public readonly isNotFound: boolean;
  public readonly isValidationError: boolean;

  constructor(message: string, statusCode: number, code: Cars24ErrorCode, isRetryable: boolean) {
    super(message);
    this.name = 'Cars24ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.isRetryable = isRetryable;
    this.isAuthError = code === 'AUTH_FAILED';
    this.isNotFound = code === 'NOT_FOUND';
    this.isValidationError = code === 'BAD_REQUEST';
    Object.setPrototypeOf(this, Cars24ApiError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export interface ICars24ApiService {
  fetchVehicleDetails(registrationNumber: string): Promise<Cars24VehicleNumberResponse>;
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const redactHeaders = (headers: Record<string, string>, secret?: string): Record<string, string> => {
  const redacted: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    redacted[key] =
      key.toLowerCase() === 'x_basic_a' || (secret && value === secret)
        ? '[REDACTED]'
        : value;
  }
  return redacted;
};

const previewBody = (body: unknown, secret?: string): string => {
  try {
    const serialized = typeof body === 'string' ? body : JSON.stringify(body);
    if (!serialized) return '';
    const sanitized = secret ? serialized.split(secret).join('[REDACTED]') : serialized;
    return sanitized.slice(0, 2000) + (sanitized.length > 2000 ? '...[truncated]' : '');
  } catch {
    return '[unserializable body]';
  }
};

const extractMessage = (body: any, statusText: string): string => {
  const candidate =
    body?.message ||
    body?.detail?.message ||
    body?.error?.message ||
    body?.error ||
    (typeof body === 'string' && body.trim() ? body.trim() : undefined) ||
    statusText ||
    'Cars24 API request failed';
  return typeof candidate === 'string' ? candidate.slice(0, 300) : 'Cars24 API request failed';
};

const credentialFingerprint = (secret?: string): { configured: boolean; length: number; sha256_12?: string } => {
  if (!secret) return { configured: false, length: 0 };
  return {
    configured: true,
    length: secret.length,
    sha256_12: crypto.createHash('sha256').update(secret).digest('hex').slice(0, 12),
  };
};

const pickResponseHeaders = (headers: Headers): Record<string, string> => {
  const picked: Record<string, string> = {};
  for (const key of ['server', 'via', 'cf-ray', 'x-amz-cf-id', 'x-amz-cf-pop', 'x-cache', 'content-type', 'content-length', 'location']) {
    const value = headers.get(key);
    if (value) picked[key] = value;
  }
  return picked;
};

export const mapCars24HttpError = (status: number, message: string): Cars24ApiError => {
  if (status === 401) {
    return new Cars24ApiError(message || 'Cars24 authentication failed', 401, 'AUTH_FAILED', false);
  }
  if (status === 400) {
    return new Cars24ApiError(message || 'Cars24 rejected the request', 400, 'BAD_REQUEST', false);
  }
  if (status === 404) {
    return new Cars24ApiError(message || 'Vehicle number not found', 404, 'NOT_FOUND', false);
  }
  if (status === 429) {
    return new Cars24ApiError(message || 'Cars24 rate limit exceeded', 429, 'RATE_LIMITED', true);
  }
  if (status >= 500 && status < 600) {
    return new Cars24ApiError(message || 'Cars24 service error', status, 'SERVER_ERROR', true);
  }
  return new Cars24ApiError(
    message || `Unexpected Cars24 API status ${status}`,
    status || 502,
    'INVALID_RESPONSE',
    false
  );
};

export class Cars24ApiService implements ICars24ApiService {
  public async fetchVehicleDetails(
    registrationNumber: string
  ): Promise<Cars24VehicleNumberResponse> {
    const config = envConfig.getCars24Config();
    if (!config.xBasicA) {
      throw new Cars24ApiError(
        'Cars24 authentication credential is not configured',
        503,
        'NOT_CONFIGURED',
        false
      );
    }

    const normalized = normalizeCars24RegistrationNumber(registrationNumber);
    const baseUrl = (config.baseUrl || CARS24_BASE_URL).replace(/\/+$/, '');
    const url = `${baseUrl}${buildCars24VehicleNumberPath(
      normalized,
      config.yearMonth || undefined
    )}`;
    const headers = getCars24Headers({ xBasicA: config.xBasicA, originSource: config.originSource });
    const timeoutMs =
      Number.isFinite(config.timeoutMs) && config.timeoutMs > 0
        ? config.timeoutMs
        : CARS24_DEFAULT_TIMEOUT_MS;
    const maxAttempts =
      Number.isFinite(config.maxRetries) && config.maxRetries >= 0
        ? config.maxRetries + 1
        : CARS24_MAX_RETRIES + 1;
    const retryDelayMs =
      Number.isFinite(config.retryDelayMs) && config.retryDelayMs >= 0
        ? config.retryDelayMs
        : CARS24_RETRY_DELAY_MS;

    const sanitize = (message: string): string =>
      config.xBasicA ? message.split(config.xBasicA).join('[REDACTED]') : message;

    logger.info('Cars24 vehicle-number lookup outgoing request', {
      fileName: 'cars24Api.service.ts',
      methodName: 'fetchVehicleDetails',
      method: 'GET',
      url,
      registrationNumberInput: registrationNumber,
      registrationNumberNormalized: normalized,
      yearMonth: config.yearMonth || undefined,
      headers: redactHeaders(headers, config.xBasicA),
      credential: credentialFingerprint(config.xBasicA),
      timeoutMs,
      maxAttempts,
      retryDelayMs,
      environment: process.env.NODE_ENV,
      isRender: Boolean(process.env.RENDER),
    });

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const startedAt = Date.now();
      let responseHeaders: Record<string, string> | undefined;
      try {
        const response = await fetch(url, { method: 'GET', headers, signal: controller.signal });
        const rawBody = await response.text();
        let body: Cars24VehicleNumberResponse | Cars24ErrorResponse | string | null = null;
        let parseFailed = false;
        try {
          body = rawBody ? (JSON.parse(rawBody) as Cars24VehicleNumberResponse | Cars24ErrorResponse) : null;
        } catch {
          parseFailed = true;
          body = rawBody;
        }
        const durationMs = Date.now() - startedAt;
        responseHeaders = pickResponseHeaders(response.headers);

        logger.info('Cars24 vehicle-number lookup response', {
          fileName: 'cars24Api.service.ts',
          methodName: 'fetchVehicleDetails',
          url,
          attempt,
          status: response.status,
          statusText: response.statusText,
          ok: response.ok,
          parseFailed,
          durationMs,
          responseHeaders,
          bodyPreview: previewBody(body, config.xBasicA),
        });

        const message = sanitize(extractMessage(body, response.statusText));

        if (!response.ok) {
          throw mapCars24HttpError(response.status, message);
        }
        if (parseFailed || !body || typeof body !== 'object') {
          throw new Cars24ApiError(
            message || 'Invalid JSON response from Cars24 API',
            502,
            'INVALID_RESPONSE',
            true
          );
        }
        if ((body as Cars24ErrorResponse).success === false) {
          const rawStatus = Number((body as Cars24ErrorResponse).status);
          const status = Number.isInteger(rawStatus) && rawStatus >= 400 ? rawStatus : 400;
          throw mapCars24HttpError(status, message);
        }
        const vehicleResponse = body as Cars24VehicleNumberResponse;
        if (!vehicleResponse.detail || typeof vehicleResponse.detail !== 'object') {
          throw new Cars24ApiError('Vehicle number not found', 404, 'NOT_FOUND', false);
        }
        return vehicleResponse;
      } catch (err: any) {
        let apiError: Cars24ApiError;
        if (err instanceof Cars24ApiError) {
          apiError = err;
        } else if (err?.name === 'AbortError') {
          apiError = new Cars24ApiError(
            `Cars24 request timed out after ${timeoutMs}ms`,
            504,
            'TIMEOUT',
            true
          );
        } else {
          apiError = new Cars24ApiError(
            sanitize(`Network error contacting Cars24 API: ${err?.message || 'Unknown error'}`),
            502,
            'NETWORK_ERROR',
            true
          );
        }

        if (!apiError.isRetryable || attempt >= maxAttempts) {
          logger.error('Cars24 vehicle-number lookup failed', {
            fileName: 'cars24Api.service.ts',
            methodName: 'fetchVehicleDetails',
            code: apiError.code,
            statusCode: apiError.statusCode,
            providerMessage: apiError.message,
            url,
            attempt,
            durationMs: Date.now() - startedAt,
            headers: redactHeaders(headers, config.xBasicA),
            credential: credentialFingerprint(config.xBasicA),
            responseHeaders,
          });
          throw apiError;
        }
        logger.warn('Retrying Cars24 vehicle-number lookup', {
          fileName: 'cars24Api.service.ts',
          methodName: 'fetchVehicleDetails',
          code: apiError.code,
          statusCode: apiError.statusCode,
          attempt,
          responseHeaders,
        });
        await sleep(retryDelayMs);
      } finally {
        clearTimeout(timer);
      }
    }

    throw new Cars24ApiError('Cars24 lookup failed', 502, 'SERVER_ERROR', false);
  }
}

let instance: Cars24ApiService | null = null;

export const getCars24ApiService = (): Cars24ApiService => {
  if (!instance) {
    instance = new Cars24ApiService();
  }
  return instance;
};

export default Cars24ApiService;

/**
 * @file cars24Api.service.ts
 * @description Cars24 ACL client. Calls the internal Python FastAPI ACL (which
 *              talks to Cars24) instead of calling Cars24 directly. Keeps the
 *              same public interface + error mapping for the domain bridge.
 * @module Services
 * @author VehicleMarket Backend
 */

import envConfig from '../config/environment';
import {
  CARS24_DEFAULT_TIMEOUT_MS,
  CARS24_MAX_RETRIES,
  CARS24_RETRY_DELAY_MS,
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

const previewBody = (body: unknown): string => {
  try {
    const serialized = typeof body === 'string' ? body : JSON.stringify(body);
    if (!serialized) return '';
    return serialized.slice(0, 2000) + (serialized.length > 2000 ? '...[truncated]' : '');
  } catch {
    return '[unserializable body]';
  }
};

const extractMessage = (body: any, statusText: string): string => {
  const candidate =
    body?.message ||
    body?.detail?.message ||
    body?.detail ||
    body?.error?.message ||
    body?.error ||
    (typeof body === 'string' && body.trim() ? body.trim() : undefined) ||
    statusText ||
    'Cars24 API request failed';
  return typeof candidate === 'string' ? candidate.slice(0, 300) : 'Cars24 API request failed';
};

const pickResponseHeaders = (headers?: Headers): Record<string, string> => {
  const picked: Record<string, string> = {};
  if (!headers || typeof headers.get !== 'function') return picked;
  for (const key of ['content-type', 'content-length', 'server']) {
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
    if (!config.aclBaseUrl) {
      throw new Cars24ApiError(
        'Cars24 ACL base URL is not configured',
        503,
        'NOT_CONFIGURED',
        false
      );
    }

    const normalized = normalizeCars24RegistrationNumber(registrationNumber);
    const baseUrl = config.aclBaseUrl.replace(/\/+$/, '');
    const url = `${baseUrl}/api/v1/vehicle-number/${encodeURIComponent(normalized)}`;
    const headers = { accept: 'application/json' };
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

    logger.info('Cars24 ACL vehicle-number lookup outgoing request', {
      fileName: 'cars24Api.service.ts',
      methodName: 'fetchVehicleDetails',
      method: 'GET',
      url,
      registrationNumberInput: registrationNumber,
      registrationNumberNormalized: normalized,
      timeoutMs,
      maxAttempts,
      retryDelayMs,
    });

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const startedAt = Date.now();
      let responseHeaders: Record<string, string> | undefined;
      try {
        const response = await fetch(url, { method: 'GET', headers, signal: controller.signal });
        const rawBody = await response.text();
        let body: any = null;
        let parseFailed = false;
        try {
          body = rawBody ? JSON.parse(rawBody) : null;
        } catch {
          parseFailed = true;
          body = rawBody;
        }
        const durationMs = Date.now() - startedAt;
        responseHeaders = pickResponseHeaders(response.headers);

        logger.info('Cars24 ACL vehicle-number lookup response', {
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
          bodyPreview: previewBody(body),
        });

        const message = extractMessage(body, response.statusText);

        if (!response.ok) {
          throw mapCars24HttpError(response.status, message);
        }
        if (parseFailed || !body || typeof body !== 'object') {
          throw new Cars24ApiError(
            message || 'Invalid JSON response from Cars24 ACL',
            502,
            'INVALID_RESPONSE',
            true
          );
        }

        // ACL wraps upstream payload as { registration_number, provider_status, data }
        const vehicleResponse = (body?.data && typeof body.data === 'object' ? body.data : body) as Cars24VehicleNumberResponse & Cars24ErrorResponse;
        if (vehicleResponse?.success === false) {
          const rawStatus = Number(vehicleResponse.status);
          const status = Number.isInteger(rawStatus) && rawStatus >= 400 ? rawStatus : 400;
          throw mapCars24HttpError(status, extractMessage(vehicleResponse, response.statusText));
        }
        if (!vehicleResponse?.detail || typeof vehicleResponse.detail !== 'object') {
          throw new Cars24ApiError('Vehicle number not found', 404, 'NOT_FOUND', false);
        }
        return vehicleResponse as Cars24VehicleNumberResponse;
      } catch (err: any) {
        let apiError: Cars24ApiError;
        if (err instanceof Cars24ApiError) {
          apiError = err;
        } else if (err?.name === 'AbortError') {
          apiError = new Cars24ApiError(
            `Cars24 ACL request timed out after ${timeoutMs}ms`,
            504,
            'TIMEOUT',
            true
          );
        } else {
          apiError = new Cars24ApiError(
            `Network error contacting Cars24 ACL: ${err?.message || 'Unknown error'}`,
            502,
            'NETWORK_ERROR',
            true
          );
        }

        if (!apiError.isRetryable || attempt >= maxAttempts) {
          logger.error('Cars24 ACL vehicle-number lookup failed', {
            fileName: 'cars24Api.service.ts',
            methodName: 'fetchVehicleDetails',
            code: apiError.code,
            statusCode: apiError.statusCode,
            providerMessage: apiError.message,
            url,
            attempt,
            durationMs: Date.now() - startedAt,
            responseHeaders,
          });
          throw apiError;
        }
        logger.warn('Retrying Cars24 ACL vehicle-number lookup', {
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

    throw new Cars24ApiError('Cars24 ACL lookup failed', 502, 'SERVER_ERROR', false);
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

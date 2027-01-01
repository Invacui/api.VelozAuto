/**
 * @file challanLookup.service.ts
 * @description Calls the FastAPI Challan Check service (which validates the
 *              upstream provider payload) and returns the normalized domain
 *              result to the Express controller.
 * @module Services
 * @author VehicleMarket Backend
 */

import envConfig from '../config/environment';
import {
  ChallanLookupError,
  ChallanLookupResult,
} from '../interfaces/challan.interface';
import logger from '../logger/index';
import { isValidRegNumber } from '../shared/helpers/registration.helper';

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const normalizeRegistrationNumber = (registrationNumber: string): string =>
  String(registrationNumber || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');

const mapHttpError = (status: number, message: string): ChallanLookupError => {
  if (status === 400) {
    return new ChallanLookupError(
      message || 'Invalid registration number',
      400,
      'PROVIDER_REJECTED_REQUEST'
    );
  }
  if (status === 504) {
    return new ChallanLookupError(
      'Challan provider request timed out',
      504,
      'PROVIDER_TIMEOUT'
    );
  }
  return new ChallanLookupError(
    message || 'Challan provider returned an unexpected response',
    502,
    status >= 500 && status < 600 ? 'PROVIDER_UNAVAILABLE' : 'PROVIDER_INVALID_RESPONSE'
  );
};

export interface IChallanLookup {
  getChallanDetails(registrationNumber: string): Promise<ChallanLookupResult>;
}

export class ChallanLookupService implements IChallanLookup {
  public async getChallanDetails(registrationNumber: string): Promise<ChallanLookupResult> {
    const normalized = normalizeRegistrationNumber(registrationNumber);
    if (!isValidRegNumber(normalized)) {
      throw new ChallanLookupError(
        'Invalid Indian vehicle registration number',
        400,
        'INVALID_REGISTRATION_NUMBER'
      );
    }

    const config = envConfig.getChallanConfig();
    if (!config.baseUrl) {
      throw new ChallanLookupError(
        'Challan FastAPI service is not configured',
        503,
        'PROVIDER_NOT_CONFIGURED'
      );
    }

    const url = `${config.baseUrl.replace(/\/+$/, '')}/api/v1/challan/${encodeURIComponent(normalized)}`;
    const maxAttempts = Math.max(1, config.maxRetries + 1);

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), config.timeoutMs);
      const startedAt = Date.now();
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: { accept: 'application/json' },
          signal: controller.signal,
        });
        const rawBody = await response.text();
        let body: any = null;
        try {
          body = rawBody ? JSON.parse(rawBody) : null;
        } catch {
          body = null;
        }

        logger.info('Challan FastAPI lookup response', {
          fileName: 'challanLookup.service.ts',
          methodName: 'getChallanDetails',
          url,
          attempt,
          status: response.status,
          durationMs: Date.now() - startedAt,
        });

        if (!response.ok) {
          const message =
            typeof body?.detail === 'string' ? body.detail : undefined;
          throw mapHttpError(response.status, message || '');
        }
        if (!body || typeof body !== 'object' || !body.summary || typeof body.summary !== 'object') {
          throw new ChallanLookupError(
            'Challan FastAPI returned an unexpected response',
            502,
            'PROVIDER_INVALID_RESPONSE'
          );
        }
        return body as ChallanLookupResult;
      } catch (err: any) {
        let error: ChallanLookupError;
        if (err instanceof ChallanLookupError) {
          error = err;
          if (error.code !== 'PROVIDER_UNAVAILABLE' || attempt >= maxAttempts) {
            throw error;
          }
        } else if (err?.name === 'AbortError') {
          error = new ChallanLookupError(
            'Challan FastAPI request timed out',
            504,
            'PROVIDER_TIMEOUT'
          );
        } else {
          error = new ChallanLookupError(
            'Challan FastAPI is temporarily unavailable',
            502,
            'PROVIDER_UNAVAILABLE'
          );
        }

        if (attempt >= maxAttempts) {
          logger.error('Challan FastAPI lookup failed', {
            fileName: 'challanLookup.service.ts',
            methodName: 'getChallanDetails',
            code: error.code,
            statusCode: error.statusCode,
            url,
            attempt,
            durationMs: Date.now() - startedAt,
          });
          throw error;
        }
        logger.warn('Retrying Challan FastAPI lookup', {
          fileName: 'challanLookup.service.ts',
          methodName: 'getChallanDetails',
          code: error.code,
          attempt,
        });
        await sleep(config.retryDelayMs);
      } finally {
        clearTimeout(timer);
      }
    }

    throw new ChallanLookupError(
      'Challan FastAPI lookup failed',
      502,
      'PROVIDER_UNAVAILABLE'
    );
  }
}

let instance: ChallanLookupService | null = null;

export const getChallanLookupService = (): ChallanLookupService => {
  if (!instance) {
    instance = new ChallanLookupService();
  }
  return instance;
};

export const getChallanDetails = (registrationNumber: string): Promise<ChallanLookupResult> =>
  getChallanLookupService().getChallanDetails(registrationNumber);

export default ChallanLookupService;

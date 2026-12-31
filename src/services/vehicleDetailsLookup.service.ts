/**
 * @file vehicleDetailsLookup.service.ts
 * @description Bridge / orchestrator for vehicle-number lookups. Validates and
 *              normalizes input, delegates to the Cars24 ACL provider service,
 *              maps the raw payload to the domain model, and translates
 *              provider errors into typed domain errors.
 * @module Services
 * @author VehicleMarket Backend
 */

import {
  IVehicleDetailsLookup,
  VehicleLookupError,
  VehicleNumberDetails,
} from '../interfaces/vehicleLookup.interface';
import logger from '../logger/index';
import { isValidRegNumber } from '../shared/helpers/registration.helper';
import { Cars24ApiError, Cars24ErrorCode, getCars24ApiService } from './cars24Api.service';
import { Cars24DataMapper } from './cars24Mapper.service';

interface DomainErrorSpec {
  statusCode: number;
  code: VehicleLookupError['code'];
  message: string;
}

const DOMAIN_ERROR_BY_PROVIDER_CODE: Record<Cars24ErrorCode, DomainErrorSpec> = {
  NOT_CONFIGURED: {
    statusCode: 503,
    code: 'PROVIDER_NOT_CONFIGURED',
    message: 'Vehicle details provider is not configured',
  },
  AUTH_FAILED: {
    statusCode: 502,
    code: 'PROVIDER_AUTHENTICATION_FAILED',
    message: 'Vehicle details provider authentication failed',
  },
  BAD_REQUEST: {
    statusCode: 502,
    code: 'PROVIDER_REJECTED_REQUEST',
    message: 'Vehicle details provider rejected the lookup request',
  },
  INVALID_RESPONSE: {
    statusCode: 502,
    code: 'PROVIDER_INVALID_RESPONSE',
    message: 'Vehicle details provider returned an unexpected response',
  },
  NOT_FOUND: {
    statusCode: 404,
    code: 'VEHICLE_NOT_FOUND',
    message: 'Vehicle details not found for the given registration number',
  },
  RATE_LIMITED: {
    statusCode: 429,
    code: 'PROVIDER_RATE_LIMITED',
    message: 'Vehicle details provider rate limit exceeded',
  },
  SERVER_ERROR: {
    statusCode: 502,
    code: 'PROVIDER_UNAVAILABLE',
    message: 'Vehicle details provider is temporarily unavailable',
  },
  TIMEOUT: {
    statusCode: 504,
    code: 'PROVIDER_TIMEOUT',
    message: 'Vehicle details provider request timed out',
  },
  NETWORK_ERROR: {
    statusCode: 502,
    code: 'PROVIDER_UNAVAILABLE',
    message: 'Vehicle details provider is temporarily unavailable',
  },
};

export const normalizeRegistrationNumber = (registrationNumber: string): string =>
  String(registrationNumber || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');

export class VehicleDetailsLookupService implements IVehicleDetailsLookup {
  public async getVehicleDetails(registrationNumber: string): Promise<VehicleNumberDetails> {
    const normalized = normalizeRegistrationNumber(registrationNumber);
    if (!isValidRegNumber(normalized)) {
      throw new VehicleLookupError(
        'Invalid Indian vehicle registration number',
        400,
        'INVALID_REGISTRATION_NUMBER'
      );
    }

    let rawResponse;
    try {
      rawResponse = await getCars24ApiService().fetchVehicleDetails(normalized);
    } catch (err: any) {
      const spec =
        err instanceof Cars24ApiError
          ? DOMAIN_ERROR_BY_PROVIDER_CODE[err.code]
          : DOMAIN_ERROR_BY_PROVIDER_CODE.NETWORK_ERROR;
      logger.error('Vehicle number lookup failed', {
        fileName: 'vehicleDetailsLookup.service.ts',
        methodName: 'getVehicleDetails',
        domainCode: spec.code,
        providerCode: err instanceof Cars24ApiError ? err.code : 'UNKNOWN',
        statusCode: spec.statusCode,
      });
      throw new VehicleLookupError(spec.message, spec.statusCode, spec.code);
    }

    return Cars24DataMapper.toVehicleNumberDetails(rawResponse, normalized);
  }
}

let instance: VehicleDetailsLookupService | null = null;

export const getVehicleDetailsLookupService = (): VehicleDetailsLookupService => {
  if (!instance) {
    instance = new VehicleDetailsLookupService();
  }
  return instance;
};

export const getVehicleDetails = (registrationNumber: string): Promise<VehicleNumberDetails> =>
  getVehicleDetailsLookupService().getVehicleDetails(registrationNumber);

export default VehicleDetailsLookupService;

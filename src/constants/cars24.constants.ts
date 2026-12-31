/**
 * @file cars24.constants.ts
 * @description Cars24 vehicle-number endpoint constants, static frontend
 *              headers, header builder and path builder for the ACL.
 * @module Constants
 * @author VehicleMarket Backend
 */

export const CARS24_BASE_URL = 'https://vehicle.cars24.team';
export const CARS24_ORIGIN_SOURCE = 'c2b-website';
export const CARS24_DEFAULT_TIMEOUT_MS = 8000;
export const CARS24_MAX_RETRIES = 2;
export const CARS24_RETRY_DELAY_MS = 500;

export const CARS24_STATIC_HEADERS: Readonly<Record<string, string>> = {
  accept: 'application/json',
  platform: 'seller',
  device_category: 'WebApp',
};

export interface Cars24HeaderOptions {
  xBasicA: string;
  originSource?: string;
}

export const getCars24Headers = (options: Cars24HeaderOptions): Record<string, string> => ({
  ...CARS24_STATIC_HEADERS,
  x_basic_a: options.xBasicA,
  origin_source: options.originSource || CARS24_ORIGIN_SOURCE,
});

export const getCurrentCars24YearMonth = (date: Date = new Date()): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export const normalizeCars24RegistrationNumber = (registrationNumber: string): string =>
  String(registrationNumber || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');

export const buildCars24VehicleNumberPath = (
  registrationNumber: string,
  yearMonth?: string
): string => {
  const segment = yearMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(yearMonth)
    ? yearMonth
    : getCurrentCars24YearMonth();
  const plate = encodeURIComponent(normalizeCars24RegistrationNumber(registrationNumber));
  return `/v1/${segment}/vehicle-number/${plate}`;
};

/**
 * @file challan.interface.ts
 * @description Domain models and typed errors for the Challan Check feature.
 * @module Interfaces
 * @author VehicleMarket Backend
 */

export interface ChallanItem {
  id: string | null;
  challan_number: string | null;
  amount: number | null;
  display_amount: string | null;
  offence: string | null;
  date: string | null;
  location: string | null;
  status: string | null;
  payment_status: string | null;
  is_payable: boolean | null;
  court_name: string | null;
}

export interface ChallanSummary {
  registration_number: string;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_type: string | null;
  pending_count: number;
  paid_count: number;
  total_pending_amount: number;
  total_online_amount: number;
  total_offline_amount: number;
  processing_status: string | null;
  is_processing: boolean;
  challans: ChallanItem[];
  no_data_message: string | null;
}

export interface ChallanLookupResult {
  registration_number: string;
  provider_status: number;
  summary: ChallanSummary;
  data: Record<string, unknown>;
}

export type ChallanLookupErrorCode =
  | 'INVALID_REGISTRATION_NUMBER'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'PROVIDER_INVALID_RESPONSE'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_REJECTED_REQUEST';

export class ChallanLookupError extends Error {
  public readonly statusCode: number;
  public readonly code: ChallanLookupErrorCode;

  constructor(message: string, statusCode: number, code: ChallanLookupErrorCode) {
    super(message);
    this.name = 'ChallanLookupError';
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, ChallanLookupError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

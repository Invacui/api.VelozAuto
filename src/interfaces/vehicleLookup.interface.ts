/**
 * @file vehicleLookup.interface.ts
 * @description Provider-agnostic ACL domain model, typed domain errors and
 *              lookup interface. No raw Cars24 field names are exposed here.
 * @module Interfaces
 * @author VehicleMarket Backend
 */

import { AppError } from '../utils/AppError';

export interface VehicleMakeModelVariant {
  make_code_id: number | null;
  model_code_id: number | null;
  variant_code_id: number | null;
  make_name: string | null;
  model_name: string | null;
  variant_name: string | null;
  fuel_name: string | null;
  gearbox_name: string | null;
}

export interface VehicleMakeSummary {
  make_code_id: number | null;
  make_name: string | null;
}

export interface VehicleModelSummary {
  body_style: string | null;
  model_code_id: number | null;
  model_name: string | null;
}

export interface VehicleModelYearSummary {
  year_identifier: number | null;
  model_year: string | null;
}

export interface VehicleRegistrationAuthority {
  state_identifier: number | null;
  state_short_code: string | null;
  state_label: string | null;
  rto_identifier: number | null;
  rto_short_code: string | null;
  city_identifier: number | null;
}

export interface VehicleNumberDetails {
  plate_number: string;
  registered_location: string | null;
  pollution_certificate_expiry: string | null;
  certificate_status: string | null;
  unladen_weight: number | string | null;
  make_model_variant: VehicleMakeModelVariant | null;
  is_hypothecated: boolean | null;
  financier_name: string | null;
  vehicle_segment: string | null;
  fuel_label: string | null;
  fuel_description_raw: string | null;
  initial_registration_date: string | null;
  exterior_color: string | null;
  emission_norms_label: string | null;
  engine_identifier: string | null;
  chassis_identifier: string | null;
  full_chassis_identifier: string | null;
  insurer_name: string | null;
  insurance_expiry_date: string | null;
  is_noc_issued: boolean | null;
  manufacture_month_year: string | null;
  fitness_expiry_date: string | null;
  road_tax_expiry_date: string | null;
  vehicle_class_label: string | null;
  model_image_url: string | null;
  seating_capacity: number | null;
  insurance_policy_number: string | null;
  is_commercial_vehicle: boolean | null;
  is_commercial_franchise_region: boolean | null;
  record_updated_at: string | null;
  make_summary: VehicleMakeSummary | null;
  model_summary: VehicleModelSummary | null;
  model_year_summary: VehicleModelYearSummary | null;
  registration_year: string | null;
  registration_authority: VehicleRegistrationAuthority | null;
  certificate_model_name: string | null;
  owner_full_name: string | null;
  owner_masked_name: string | null;
  certificate_vehicle_class: string | null;
  owner_sequence_number: string | null;
}

export type VehicleLookupErrorCode =
  | 'INVALID_REGISTRATION_NUMBER'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'PROVIDER_AUTHENTICATION_FAILED'
  | 'PROVIDER_REJECTED_REQUEST'
  | 'PROVIDER_INVALID_RESPONSE'
  | 'VEHICLE_NOT_FOUND'
  | 'PROVIDER_RATE_LIMITED'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_TIMEOUT';

export class VehicleLookupError extends AppError {
  public readonly code: VehicleLookupErrorCode;

  constructor(message: string, statusCode: number, code: VehicleLookupErrorCode) {
    super(message, statusCode);
    this.name = 'VehicleLookupError';
    this.code = code;
    Object.setPrototypeOf(this, VehicleLookupError.prototype);
  }
}

export interface IVehicleDetailsLookup {
  getVehicleDetails(registrationNumber: string): Promise<VehicleNumberDetails>;
}

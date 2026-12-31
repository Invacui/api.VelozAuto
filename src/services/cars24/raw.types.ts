/**
 * @file raw.types.ts
 * @description Raw Cars24 vehicle-number API response and error shapes.
 *              Only this file, cars24Api.service.ts and cars24Mapper.service.ts
 *              may reference raw Cars24 field names.
 * @module Services/Cars24
 * @author VehicleMarket Backend
 */

export interface Cars24VehicleMmv {
  makeId?: number | null;
  modelId?: number | null;
  variantId?: number | null;
  makeDisplay?: string | null;
  modelDisplay?: string | null;
  variantDisplayName?: string | null;
  fuelType?: string | null;
  transmissionType?: string | null;
  additionalFields?: Record<string, unknown> | null;
}

export interface Cars24Brand {
  make_id?: number | null;
  make_display?: string | null;
}

export interface Cars24Model {
  bodyType?: string | null;
  model_id?: number | null;
  model_display?: string | null;
}

export interface Cars24Year {
  year_id?: number | null;
  year?: string | null;
}

export interface Cars24States {
  state_id?: number | null;
  state_code?: string | null;
  state_name?: string | null;
}

export interface Cars24Rto {
  rto_detail_id?: number | null;
  rto_code?: string | null;
  city_id?: number | null;
}

export interface Cars24VehicleDetail {
  registeredPlace?: string | null;
  pucUpTo?: string | null;
  rcStatus?: string | null;
  unladenWt?: number | string | null;
  vehicleMmv?: Cars24VehicleMmv | null;
  hypothecation?: boolean | null;
  financier?: string | null;
  vehicleCategory?: string | null;
  fuelType?: string | null;
  rawFuelType?: string | null;
  registeredAt?: string | null;
  color?: string | null;
  rcNormsDesc?: string | null;
  engineNo?: string | null;
  chassisNo?: string | null;
  chassisNoFull?: string | null;
  insuranceCompany?: string | null;
  insuranceUpTo?: string | null;
  rtoNocIssued?: string | boolean | null;
  manufacturingMonthYr?: string | null;
  fitnessUpTo?: string | null;
  taxUpTo?: string | null;
  vehicleClassDesc?: string | null;
  registrationNumber?: string | null;
  modelImageUrl?: string | null;
  seatCap?: string | number | null;
  insurancePolicyNo?: string | null;
  isCommercial?: boolean | null;
  isCommercialFrachiseRegion?: boolean | null;
  updatedAt?: string | null;
  brand?: Cars24Brand | null;
  model?: Cars24Model | null;
  year?: Cars24Year | null;
  regn_year?: string | null;
  states?: Cars24States | null;
  RTO?: Cars24Rto | null;
  rc_model?: string | null;
  full_details?: unknown;
  rc_owner_name?: string | null;
  rc_owner_name_masked?: string | null;
  rc_vh_class_desc?: string | null;
  rc_owner_sr?: string | null;
  ds_details?: unknown;
}

export interface Cars24VehicleNumberResponse {
  name?: string | null;
  type?: string | null;
  message?: string | null;
  status?: string | null;
  detail?: Cars24VehicleDetail | null;
  success?: boolean;
}

export interface Cars24ErrorResponse {
  name?: string | null;
  type?: string | null;
  message?: string | null;
  status?: string | number | null;
  success?: boolean;
  detail?: unknown;
}

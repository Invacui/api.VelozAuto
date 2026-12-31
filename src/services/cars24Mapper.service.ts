/**
 * @file cars24Mapper.service.ts
 * @description Pure ACL mapper translating the raw Cars24 vehicle-number
 *              payload into our own domain model. Raw Cars24 field names must
 *              never leak outside the ACL.
 * @module Services
 * @author VehicleMarket Backend
 */

import {
  VehicleMakeModelVariant,
  VehicleNumberDetails,
  VehicleRegistrationAuthority,
} from '../interfaces/vehicleLookup.interface';
import {
  Cars24Brand,
  Cars24Model,
  Cars24Rto,
  Cars24States,
  Cars24VehicleDetail,
  Cars24VehicleMmv,
  Cars24VehicleNumberResponse,
  Cars24Year,
} from './cars24/raw.types';

const toNullableString = (value: unknown): string | null =>
  value === null || value === undefined ? null : String(value);

const toNullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toNullableBoolean = (value: string | boolean | null | undefined): boolean | null => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return null;
};

export class Cars24DataMapper {
  public static toVehicleNumberDetails(
    raw: Cars24VehicleNumberResponse,
    fallbackPlateNumber: string = ''
  ): VehicleNumberDetails {
    const detail: Cars24VehicleDetail = raw?.detail || {};

    return {
      plate_number: toNullableString(detail.registrationNumber) || fallbackPlateNumber,
      registered_location: toNullableString(detail.registeredPlace),
      pollution_certificate_expiry: toNullableString(detail.pucUpTo),
      certificate_status: toNullableString(detail.rcStatus),
      unladen_weight:
        detail.unladenWt === null || detail.unladenWt === undefined
          ? null
          : detail.unladenWt,
      make_model_variant: Cars24DataMapper.toMakeModelVariant(detail.vehicleMmv),
      is_hypothecated: toNullableBoolean(detail.hypothecation),
      financier_name: toNullableString(detail.financier),
      vehicle_segment: toNullableString(detail.vehicleCategory),
      fuel_label: toNullableString(detail.fuelType),
      fuel_description_raw: toNullableString(detail.rawFuelType),
      initial_registration_date: toNullableString(detail.registeredAt),
      exterior_color: toNullableString(detail.color),
      emission_norms_label: toNullableString(detail.rcNormsDesc),
      engine_identifier: toNullableString(detail.engineNo),
      chassis_identifier: toNullableString(detail.chassisNo),
      full_chassis_identifier: toNullableString(detail.chassisNoFull),
      insurer_name: toNullableString(detail.insuranceCompany),
      insurance_expiry_date: toNullableString(detail.insuranceUpTo),
      is_noc_issued: toNullableBoolean(detail.rtoNocIssued),
      manufacture_month_year: toNullableString(detail.manufacturingMonthYr),
      fitness_expiry_date: toNullableString(detail.fitnessUpTo),
      road_tax_expiry_date: toNullableString(detail.taxUpTo),
      vehicle_class_label: toNullableString(detail.vehicleClassDesc),
      model_image_url: toNullableString(detail.modelImageUrl),
      seating_capacity: toNullableNumber(detail.seatCap),
      insurance_policy_number: toNullableString(detail.insurancePolicyNo),
      is_commercial_vehicle: toNullableBoolean(detail.isCommercial),
      is_commercial_franchise_region: toNullableBoolean(detail.isCommercialFrachiseRegion),
      record_updated_at: toNullableString(detail.updatedAt),
      make_summary: Cars24DataMapper.toMakeSummary(detail.brand),
      model_summary: Cars24DataMapper.toModelSummary(detail.model),
      model_year_summary: Cars24DataMapper.toModelYearSummary(detail.year),
      registration_year: toNullableString(detail.regn_year),
      registration_authority: Cars24DataMapper.toRegistrationAuthority(detail.states, detail.RTO),
      certificate_model_name: toNullableString(detail.rc_model),
      owner_full_name: toNullableString(detail.rc_owner_name),
      owner_masked_name: toNullableString(detail.rc_owner_name_masked),
      certificate_vehicle_class: toNullableString(detail.rc_vh_class_desc),
      owner_sequence_number: toNullableString(detail.rc_owner_sr),
    };
  }

  private static toMakeModelVariant(
    mmv: Cars24VehicleMmv | null | undefined
  ): VehicleMakeModelVariant | null {
    if (!mmv) return null;
    return {
      make_code_id: toNullableNumber(mmv.makeId),
      model_code_id: toNullableNumber(mmv.modelId),
      variant_code_id: toNullableNumber(mmv.variantId),
      make_name: toNullableString(mmv.makeDisplay),
      model_name: toNullableString(mmv.modelDisplay),
      variant_name: toNullableString(mmv.variantDisplayName),
      fuel_name: toNullableString(mmv.fuelType),
      gearbox_name: toNullableString(mmv.transmissionType),
    };
  }

  private static toMakeSummary(brand: Cars24Brand | null | undefined) {
    if (!brand) return null;
    return {
      make_code_id: toNullableNumber(brand.make_id),
      make_name: toNullableString(brand.make_display),
    };
  }

  private static toModelSummary(model: Cars24Model | null | undefined) {
    if (!model) return null;
    return {
      body_style: toNullableString(model.bodyType),
      model_code_id: toNullableNumber(model.model_id),
      model_name: toNullableString(model.model_display),
    };
  }

  private static toModelYearSummary(year: Cars24Year | null | undefined) {
    if (!year) return null;
    return {
      year_identifier: toNullableNumber(year.year_id),
      model_year: toNullableString(year.year),
    };
  }

  private static toRegistrationAuthority(
    states: Cars24States | null | undefined,
    rto: Cars24Rto | null | undefined
  ): VehicleRegistrationAuthority | null {
    if (!states && !rto) return null;
    return {
      state_identifier: toNullableNumber(states?.state_id),
      state_short_code: toNullableString(states?.state_code),
      state_label: toNullableString(states?.state_name),
      rto_identifier: toNullableNumber(rto?.rto_detail_id),
      rto_short_code: toNullableString(rto?.rto_code),
      city_identifier: toNullableNumber(rto?.city_id),
    };
  }
}

export default Cars24DataMapper;

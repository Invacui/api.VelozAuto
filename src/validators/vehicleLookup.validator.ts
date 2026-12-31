/**
 * @file vehicleLookup.validator.ts
 * @description Joi schemas for the vehicle-number lookup route.
 * @module Validators
 * @author VehicleMarket Backend
 */

import Joi from 'joi';
import { regNumberSchema } from './common.validator';

export const vehicleNumberParamSchema = Joi.object({
  registrationNumber: regNumberSchema.required(),
});

export default { vehicleNumberParamSchema };

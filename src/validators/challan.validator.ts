/**
 * @file challan.validator.ts
 * @description Joi schemas for the challan lookup route.
 * @module Validators
 * @author VehicleMarket Backend
 */

import Joi from 'joi';
import { regNumberSchema } from './common.validator';

export const challanNumberParamSchema = Joi.object({
  registrationNumber: regNumberSchema.required(),
});

export default { challanNumberParamSchema };

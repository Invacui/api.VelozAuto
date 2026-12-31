/**
 * @file vehicleLookup.routes.ts
 * @description Vehicle-number details lookup routes mounted at
 *              /api/v1/vehicle-lookup.
 * @module Routes
 * @author VehicleMarket Backend
 */

import { Router } from 'express';
import validate from '../middleware/validate.middleware';
import * as vehicleLookupController from '../controllers/vehicleLookup.controller';
import { vehicleNumberParamSchema } from '../validators/vehicleLookup.validator';

const router = Router();

router.get(
  '/number/:registrationNumber',
  validate({ params: vehicleNumberParamSchema }),
  vehicleLookupController.getVehicleDetailsByNumber
);

export default router;

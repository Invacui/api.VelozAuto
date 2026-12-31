/**
 * @file vehicleLookup.controller.ts
 * @description HTTP handler for vehicle-number details lookup. Delegates
 *              exclusively to the ACL domain bridge.
 * @module Controllers
 * @author VehicleMarket Backend
 */

import { Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { successResponse } from '../utils/apiResponse';
import { getVehicleDetails } from '../services/vehicleDetailsLookup.service';

export const getVehicleDetailsByNumber = asyncHandler(async (req, res: Response) => {
  const details = await getVehicleDetails(req.params.registrationNumber);
  successResponse(res, details, 'Vehicle details fetched successfully');
});

export default { getVehicleDetailsByNumber };

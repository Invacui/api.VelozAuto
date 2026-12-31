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
import logger from '../logger/index';
import { getVehicleDetails } from '../services/vehicleDetailsLookup.service';

export const getVehicleDetailsByNumber = asyncHandler(async (req, res: Response) => {
  logger.info('Vehicle lookup API called', {
    fileName: 'vehicleLookup.controller.ts',
    methodName: 'getVehicleDetailsByNumber',
    registrationNumber: req.params.registrationNumber,
    query: req.query,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  const details = await getVehicleDetails(req.params.registrationNumber);
  successResponse(res, details, 'Vehicle details fetched successfully');
});

export default { getVehicleDetailsByNumber };

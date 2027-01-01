/**
 * @file challan.controller.ts
 * @description HTTP handler for challan-number lookup. Delegates to the
 *              FastAPI-backed Challan Lookup service.
 * @module Controllers
 * @author VehicleMarket Backend
 */

import { Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { successResponse } from '../utils/apiResponse';
import logger from '../logger/index';
import { getChallanDetails } from '../services/challanLookup.service';

export const getChallanDetailsByNumber = asyncHandler(async (req, res: Response) => {
  logger.info('Challan lookup API called', {
    fileName: 'challan.controller.ts',
    methodName: 'getChallanDetailsByNumber',
    registrationNumber: req.params.registrationNumber,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  const result = await getChallanDetails(req.params.registrationNumber);
  successResponse(res, result, 'Challan details fetched successfully');
});

export default { getChallanDetailsByNumber };

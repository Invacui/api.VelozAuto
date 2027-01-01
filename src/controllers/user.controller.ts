/**
 * @file user.controller.ts
 * @description Self-service user HTTP handlers.
 * @module Controllers
 * @author VehicleMarket Backend
 */

import { Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { successResponse } from '../utils/apiResponse';
import { AuthenticatedRequest } from '../types';
import * as userService from '../services/user.service';

export const setSellerMode = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await userService.setSellerMode(req.user!.id, req.body.enabled === true);
  successResponse(res, user, req.body.enabled ? 'Seller mode enabled' : 'Seller mode disabled');
});

export default { setSellerMode };

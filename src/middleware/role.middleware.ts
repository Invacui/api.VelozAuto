/**
 * @file role.middleware.ts
 * @description Role-based access control middleware.
 * @module Middleware
 * @author VehicleMarket Backend
 */

import { Request, Response, NextFunction } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { errorResponse } from '../utils/apiResponse';
import { UserRole } from '../types';
import * as userDao from '../dao/user.dao';

export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      errorResponse(res, 'Authentication required', 401, 'UNAUTHORIZED');
      return;
    }

    if (!roles.includes(req.user.role as UserRole)) {
      errorResponse(res, 'Insufficient permissions to access this resource', 403, 'FORBIDDEN');
      return;
    }

    next();
  };
};

export const requireStaffOrSellerMode = asyncHandler(async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.user) {
    errorResponse(res, 'Authentication required', 401, 'UNAUTHORIZED');
    return;
  }
  if (req.user.role === 'ADMIN' || req.user.role === 'EMPLOYEE') {
    next();
    return;
  }
  const user = await userDao.findById(req.user.id);
  if (!user?.sellerMode || user.deletedAt || user.isActive === false) {
    errorResponse(res, 'Enable seller mode to manage vehicle listings.', 403, 'FORBIDDEN');
    return;
  }
  next();
});

export default requireRole;

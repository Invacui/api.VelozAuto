/**
 * @file user.service.ts
 * @description Self-service user preferences (permanent seller mode).
 * @module Services
 * @author VehicleMarket Backend
 */

import * as userDao from '../dao/user.dao';
import { AppError } from '../utils/AppError';

export const setSellerMode = async (userId: string, enabled: boolean) => {
  if (!enabled) throw new AppError('Seller mode cannot be turned off.', 403);
  const user = await userDao.findById(userId);
  if (!user || user.deletedAt) throw new AppError('User not found.', 404);
  const updated = user.sellerMode ? user : await userDao.updateById(userId, { sellerMode: true });
  if (!updated) throw new AppError('User not found.', 404);
  return {
    id: String(updated._id),
    name: updated.name,
    email: updated.email,
    role: updated.role,
    isVendor: !!updated.isVendor,
    sellerMode: !!updated.sellerMode,
    companyName: updated.companyName ?? null,
    emailVerified: !!updated.emailVerified,
    phoneVerified: !!updated.phoneVerified,
    phone: updated.phone,
    profileImage: updated.profileImage,
  };
};

export default { setSellerMode };

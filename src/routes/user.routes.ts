/**
 * @file user.routes.ts
 * @description Self-service user routes mounted at /api/v1/users.
 * @module Routes
 * @author VehicleMarket Backend
 */

import { Router } from 'express';
import Joi from 'joi';
import validate from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';
import * as userController from '../controllers/user.controller';

const router = Router();

router.patch(
  '/me/seller-mode',
  authenticate,
  validate({ body: Joi.object({ enabled: Joi.boolean().required() }) }),
  userController.setSellerMode
);

export default router;

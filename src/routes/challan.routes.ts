/**
 * @file challan.routes.ts
 * @description Challan Check routes mounted at /api/v1/challan.
 * @module Routes
 * @author VehicleMarket Backend
 */

import { Router } from 'express';
import validate from '../middleware/validate.middleware';
import * as challanController from '../controllers/challan.controller';
import { challanNumberParamSchema } from '../validators/challan.validator';

const router = Router();

router.get(
  '/number/:registrationNumber',
  validate({ params: challanNumberParamSchema }),
  challanController.getChallanDetailsByNumber
);

export default router;

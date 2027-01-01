import express from 'express';
import request from 'supertest';
import vehicles from '../../routes/vehicle.routes';
import users from '../../routes/user.routes';
import * as dao from '../../dao/vehicle.dao';
import * as userDao from '../../dao/user.dao';
import { sendEmail } from '../../services/email.service';

jest.mock('../../logger/index', () => ({ info: jest.fn(), error: jest.fn() }));
jest.mock('../../services/email.service', () => ({ sendEmail: jest.fn() }));
jest.mock('../../services/upload.service', () => ({}));
jest.mock('../../shared/lib/storage.lib', () => ({}));
jest.mock('../../dao/brand.dao', () => ({ findById: async () => ({ name: 'Test', isActive: true }) }));
jest.mock('../../dao/vehicle.dao', () => ({
  LIST_FIELDS: 'status', create: jest.fn(), findBySlug: jest.fn(), findById: jest.fn(), findByIdFull: jest.fn(),
  updateById: jest.fn(), publish: jest.fn(), findMany: jest.fn(), countAll: jest.fn(),
}));
jest.mock('../../dao/user.dao', () => ({ findById: jest.fn(), updateById: jest.fn(), findByIds: jest.fn() }));
jest.mock('../../middleware/auth.middleware', () => ({
  authenticate(req: any, _res: any, next: any) {
    req.user = { id: req.get('actor') || 'seller', role: req.get('role') || 'USER' };
    next();
  },
}));

const app = express();
app.use(express.json());
app.use('/vehicles', vehicles);
app.use('/users', users);
app.use((err: any, _req: any, res: any, _next: any) => res.status(err.statusCode || 500).json({ message: err.message }));
const id = '123456789012345678901234';
const path = '/vehicles/' + id;
const input = {
  category: 'PASSENGER_CAR', usageType: 'PRIVATE', brand: id, model: 'City',
  fuelType: 'PETROL', transmission: 'MANUAL', ownerCount: '1ST', price: 150000,
  accidentHistory: 'NONE', tyreCondition: 'GOOD', locationState: 'Maharashtra',
  locationCity: 'Pune', locationPincode: '411001', images: [{ url: 'https://example.com/car.jpg' }],
};
const seller = { _id: 'seller', role: 'USER', email: 'seller@example.com', sellerMode: true };
const draft = { ...input, _id: id, status: 'DRAFT', createdBy: 'seller' };

beforeEach(() => {
  jest.resetAllMocks();
  (userDao.findById as jest.Mock).mockResolvedValue(seller);
  (dao.findByIdFull as jest.Mock).mockResolvedValue(draft);
  (dao.findById as jest.Mock).mockResolvedValue(draft);
  (dao.create as jest.Mock).mockImplementation(data => ({ ...data, _id: id }));
  (dao.publish as jest.Mock).mockResolvedValue({ ...draft, status: 'ACTIVE' });
  (dao.findMany as jest.Mock).mockResolvedValue([]);
  (dao.countAll as jest.Mock).mockResolvedValue(0);
});

it('requires permanent opt-in without granting staff privileges', async () => {
  (userDao.findById as jest.Mock).mockResolvedValue({ ...seller, sellerMode: false });
  (userDao.updateById as jest.Mock).mockResolvedValue(seller);
  await request(app).post('/vehicles').send(input).expect(403);
  const result = await request(app).patch('/users/me/seller-mode').send({ enabled: true }).expect(200);
  expect(result.body.data).toMatchObject({ role: 'USER', sellerMode: true });
  await request(app).patch('/users/me/seller-mode').send({ enabled: false }).expect(403);
  expect(userDao.updateById).toHaveBeenCalledTimes(1);
});

it.each(['USER', 'EMPLOYEE'])('forces %s creations to draft and blocks self-approval', async role => {
  const result = await request(app).post('/vehicles').set('role', role)
    .send({ ...input, status: 'ACTIVE', isFeatured: true }).expect(201);
  expect(result.body.data).toMatchObject({ status: 'DRAFT', isFeatured: false, createdBy: 'seller' });
  for (const status of ['ACTIVE', 'SOLD', 'RESERVED']) {
    await request(app).patch(path + '/status').set('role', role).send({ status }).expect(403);
  }
  await request(app).put(path).set('role', role).send({ ...input, status: 'ACTIVE' }).expect(403);
  expect(sendEmail).not.toHaveBeenCalled();
});

it('restricts owner reads and keeps drafts out of public queries', async () => {
  await request(app).get('/vehicles/mine').expect(200);
  expect(dao.findMany).toHaveBeenCalledWith(expect.objectContaining({ createdBy: 'seller' }), expect.anything(), expect.anything());
  await request(app).get('/vehicles/admin/' + id).set('actor','other').expect(403);
  await request(app).get(path).expect(404);
  await request(app).get('/vehicles?status=DRAFT').expect(400);
  await request(app).get('/vehicles?q=City').expect(200);
  expect(dao.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ status: { $in: ['ACTIVE', 'RESERVED'] } }), expect.anything(), expect.anything());
  await request(app).get('/vehicles/admin/all?status=DRAFT').set('role', 'ADMIN').expect(200);
});

it('requires photos and sends one live email to the owner on approval', async () => {
  (dao.findByIdFull as jest.Mock).mockResolvedValueOnce({ ...draft, images: [] });
  const approve = () => request(app).patch(path + '/status').set('role', 'ADMIN').set('actor','admin').send({ status: 'ACTIVE' });
  await approve().expect(422);
  await approve().expect(200);
  const active = { ...draft, status: 'ACTIVE' };
  (dao.findByIdFull as jest.Mock).mockResolvedValue(active);
  (dao.updateById as jest.Mock).mockResolvedValue(active);
  await approve().expect(200);
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(sendEmail).toHaveBeenCalledWith(seller.email, 'SELL_LISTED', expect.objectContaining({ requestId: id }));
  await request(app).put(path).send(input).expect(200);
  expect(dao.updateById).toHaveBeenCalledWith(id, expect.objectContaining({ status: 'DRAFT' }));
});

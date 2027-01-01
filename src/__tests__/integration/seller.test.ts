import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { sendEmail } from '../../services/email.service';

jest.mock('../../services/email.service', () => ({ sendEmail: jest.fn() }));

let mongo: MongoMemoryServer;
afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

it('takes a user from opt-in through private draft, admin review and public search', async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const app = (await import('../../app')).default;
  const User = (await import('../../models/User.model')).default;
  const Brand = (await import('../../models/Brand.model')).default;
  const Vehicle = (await import('../../models/Vehicle.model')).default;
  await Vehicle.init();
  const brand = await Brand.create({ name: 'Maruti', slug: 'maruti', categories: ['PASSENGER_CAR'], isActive: true });
  const api = '/api/v1';
  const login = async (role: 'ADMIN' | 'USER', phone: string) => {
    const email = role.toLowerCase() + '@example.com';
    const password = 'Example123';
    await User.create({ name: role, email, passwordHash: password, role, phone });
    const res = await request(app).post(api + '/auth/login').send({ email, password }).expect(200);
    expect(res.body.data.user.role).toBe(role);
    return { Authorization: 'Bearer ' + res.body.data.accessToken };
  };
  const admin = await login('ADMIN', '9000000001');
  const seller = await login('USER', '9000000002');
  const vehicles = api + '/vehicles';
  await request(app).get(api + '/admin/dashboard').set(seller).expect(403);
  await request(app).patch(api + '/users/me/seller-mode').set(seller).send({ enabled: true }).expect(200);
  await request(app).get(api + '/admin/users').set(seller).expect(403);
  const result = await request(app).post(vehicles).set(seller).send({
    category: 'PASSENGER_CAR', usageType: 'PRIVATE', brand: brand.id, model: 'Swift',
    fuelType: 'PETROL', transmission: 'MANUAL', ownerCount: '1ST', price: 150000,
    accidentHistory: 'NONE', tyreCondition: 'GOOD', locationState: 'Maharashtra',
    locationCity: 'Pune', locationPincode: '411001', status: 'ACTIVE',
  }).expect(201);
  const { id, slug, status } = result.body.data;
  expect(status).toBe('DRAFT');
  const path = vehicles + '/' + id;
  await request(app).post(path + '/images/urls').set(seller).send({ images: [{ url: 'https://example.com/car.jpg' }] }).expect(201);
  const dashboard = await request(app).get(api + '/admin/dashboard').set(seller).expect(200);
  expect(dashboard.body.data.vehicles.draft).toBe(1);
  const queue = await request(app).get(vehicles + '/admin/all?status=DRAFT').set(admin).expect(200);
  expect(queue.body.data[0].id).toBe(id);
  await request(app).get(vehicles + '/slug/' + slug).expect(404);
  const search = () => request(app).get(vehicles + '?q=Swift').expect(200);
  expect((await search()).body.data).toHaveLength(0);
  await request(app).patch(path + '/status').set(seller).send({ status: 'ACTIVE' }).expect(403);
  await request(app).patch(path + '/status').set(admin).send({ status: 'ACTIVE' }).expect(200);
  expect((await search()).body.data[0].id).toBe(id);
  await request(app).get(vehicles + '/slug/' + slug).expect(200);
  expect(sendEmail).toHaveBeenCalledWith('user@example.com', 'SELL_LISTED', expect.objectContaining({ vehicleName: 'Maruti Swift' }));
});

/**
 * @file vehicleLookup.route.test.ts
 * @description HTTP-level tests for the vehicle-number lookup endpoint,
 *              asserting the controller delegates through the ACL bridge.
 */
import request from 'supertest';

const mockFetch = jest.fn();
(global as any).fetch = mockFetch;

jest.mock('../../logger/index', () => ({
  __esModule: true,
  default: { info: jest.fn(), debug: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const CREDENTIAL = 'Basic dGVzdC1jcmVkZW50aWFs';
let app: any;

beforeAll(async () => {
  app = (await import('../../app')).default;
});

beforeEach(() => {
  mockFetch.mockReset();
  process.env.CARS24_BASE_URL = 'https://vehicle.cars24.team';
  process.env.CARS24_X_BASIC_A = CREDENTIAL;
  process.env.CARS24_YEAR_MONTH = '2025-09';
  process.env.CARS24_MAX_RETRIES = '0';
  process.env.CARS24_RETRY_DELAY_MS = '0';
});

describe('GET /api/v1/vehicle-lookup/number/:registrationNumber', () => {
  it('returns the ACL domain model on success', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({
        name: 'Vehicle Number Details',
        type: 'Success',
        message: 'Vehicle Details fetched successfully',
        status: '200',
        success: true,
        detail: {
          registrationNumber: 'DL2CBF6137',
          rcStatus: 'ACTIVE',
          seatCap: '5',
          brand: { make_id: 51, make_display: 'KIA' },
          states: { state_id: 1, state_code: 'DL', state_name: 'Delhi' },
        },
      }),
    });

    const res = await request(app).get('/api/v1/vehicle-lookup/number/dl2cbf6137');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      plate_number: 'DL2CBF6137',
      certificate_status: 'ACTIVE',
      seating_capacity: 5,
    });
    expect(mockFetch.mock.calls[0][0]).toBe(
      'https://vehicle.cars24.team/v1/2025-09/vehicle-number/DL2CBF6137'
    );
    expect(mockFetch.mock.calls[0][1].headers).toEqual(
      expect.objectContaining({ x_basic_a: CREDENTIAL, origin_source: 'c2b-website' })
    );
  });

  it('rejects malformed registration numbers with 400 before calling fetch', async () => {
    const res = await request(app).get('/api/v1/vehicle-lookup/number/INVALID');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('maps a provider 404 to VEHICLE_NOT_FOUND (404)', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: async () => ({ message: 'Not found' }),
    });
    const res = await request(app).get('/api/v1/vehicle-lookup/number/DL2CBF6137');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('VEHICLE_NOT_FOUND');
  });
});

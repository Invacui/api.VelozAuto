/**
 * @file challan.route.test.ts
 * @description HTTP-level tests for the Challan Check endpoint with the
 *              FastAPI service mocked via global fetch.
 */
import request from 'supertest';

const mockFetch = jest.fn();
(global as any).fetch = mockFetch;

jest.mock('../../logger/index', () => ({
  __esModule: true,
  default: { info: jest.fn(), debug: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const SUMMARY = {
  registration_number: 'DL2CBF6137',
  vehicle_make: 'KIA',
  vehicle_model: 'SONET',
  vehicle_type: 'LMV',
  pending_count: 3,
  paid_count: 0,
  total_pending_amount: 4000,
  total_online_amount: 4000,
  total_offline_amount: 0,
  processing_status: 'processed',
  is_processing: false,
  challans: [
    {
      id: 'DL2CBF6137_2025-12-17 17:30:44_500',
      challan_number: '#############',
      amount: 500,
      display_amount: '₹1500',
      offence: 'violation of parking rules',
      date: 'Issued on 17 Dec, 2025',
      location: 'Lajpat Nagar, Delhi',
      status: 'Challan may go to court soon',
      payment_status: null,
      is_payable: true,
      court_name: null,
    },
  ],
  no_data_message: null,
};

const fastApiPayload = {
  registration_number: 'DL2CBF6137',
  provider_status: 200,
  summary: SUMMARY,
  data: { meta: { regNumber: 'DL2CBF6137' }, data: [], debug: {} },
};

const mockResponse = (overrides: any = {}): any => ({
  ok: true,
  status: 200,
  statusText: 'OK',
  text: async () => JSON.stringify(fastApiPayload),
  ...overrides,
});

let app: any;

beforeAll(async () => {
  app = (await import('../../app')).default;
});

beforeEach(() => {
  mockFetch.mockReset();
  process.env.CHALLAN_FASTAPI_BASE_URL = 'http://localhost:8000';
  process.env.CHALLAN_MAX_RETRIES = '0';
  process.env.CHALLAN_RETRY_DELAY_MS = '0';
  process.env.CHALLAN_TIMEOUT_MS = '2000';
});

describe('GET /api/v1/challan/number/:registrationNumber', () => {
  it('returns the normalized challan result on success', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse());
    const res = await request(app).get('/api/v1/challan/number/dl2cbf6137');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.summary).toMatchObject({
      registration_number: 'DL2CBF6137',
      pending_count: 3,
      total_pending_amount: 4000,
    });
    expect(mockFetch.mock.calls[0][0]).toBe(
      'http://localhost:8000/api/v1/challan/DL2CBF6137'
    );
  });

  it('rejects malformed registration numbers with 400 before calling fetch', async () => {
    const res = await request(app).get('/api/v1/challan/number/INVALID');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('returns 503 when FastAPI base URL is not configured', async () => {
    delete process.env.CHALLAN_FASTAPI_BASE_URL;
    delete process.env.CARS24_ACL_BASE_URL;
    const res = await request(app).get('/api/v1/challan/number/DL2CBF6137');
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('PROVIDER_NOT_CONFIGURED');
  });

  it('maps FastAPI 504 to PROVIDER_TIMEOUT', async () => {
    mockFetch.mockResolvedValueOnce(
      mockResponse({
        ok: false,
        status: 504,
        text: async () => JSON.stringify({ detail: 'Challan provider request timed out' }),
      })
    );
    const res = await request(app).get('/api/v1/challan/number/DL2CBF6137');
    expect(res.status).toBe(504);
    expect(res.body.error).toBe('PROVIDER_TIMEOUT');
  });

  it('maps invalid FastAPI payload to PROVIDER_INVALID_RESPONSE', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ text: async () => '{"unexpected":true}' }));
    const res = await request(app).get('/api/v1/challan/number/DL2CBF6137');
    expect(res.status).toBe(502);
    expect(res.body.error).toBe('PROVIDER_INVALID_RESPONSE');
  });
});

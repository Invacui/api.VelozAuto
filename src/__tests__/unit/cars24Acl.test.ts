/**
 * @file cars24Acl.test.ts
 * @description Unit tests for the Cars24 ACL: constants, provider fetch,
 *              error mapping, retries, pure mapper and domain bridge.
 */
import {
  buildCars24VehicleNumberPath,
  CARS24_BASE_URL,
  getCurrentCars24YearMonth,
  getCars24Headers,
  normalizeCars24RegistrationNumber,
} from '../../constants/cars24.constants';
import { VehicleLookupError } from '../../interfaces/vehicleLookup.interface';
import { Cars24ApiService, getCars24ApiService } from '../../services/cars24Api.service';
import { Cars24DataMapper } from '../../services/cars24Mapper.service';
import { getVehicleDetails, VehicleDetailsLookupService } from '../../services/vehicleDetailsLookup.service';
import { Cars24VehicleNumberResponse } from '../../services/cars24/raw.types';

jest.mock('../../logger/index', () => ({
  __esModule: true,
  default: { info: jest.fn(), debug: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const mockFetch = jest.fn();
(global as any).fetch = mockFetch;

const TEST_CREDENTIAL = 'Basic dGVzdC1jcmVkZW50aWFs';
const BASE_URL = 'https://vehicle.cars24.team';
const YEAR_MONTH = '2025-09';
const PLATE = 'DL2CBF6137';

const SAMPLE_RAW_RESPONSE: Cars24VehicleNumberResponse = {
  name: 'Vehicle Number Details',
  type: 'Success',
  message: 'Vehicle Details fetched successfully',
  status: '200',
  detail: {
    registeredPlace: 'I P ESTATE, DELHI',
    pucUpTo: '2026-04-28',
    rcStatus: 'ACTIVE',
    unladenWt: null,
    vehicleMmv: {
      makeId: 51,
      modelId: 511,
      variantId: 13062,
      makeDisplay: 'KIA',
      modelDisplay: 'SONET',
      variantDisplayName: 'GTX PLUS 1.0 TURBO PETROL DCT',
      fuelType: 'Petrol',
      transmissionType: 'AT',
      additionalFields: {},
    },
    hypothecation: true,
    financier: 'State Bank of India',
    vehicleCategory: 'LMV',
    fuelType: null,
    rawFuelType: 'PETROL/ETHANOL',
    registeredAt: '2025-04-29',
    color: 'CLEAR WHITE',
    rcNormsDesc: 'BHARAT STAGE VI',
    engineNo: null,
    chassisNo: null,
    chassisNoFull: null,
    insuranceCompany: 'Bajaj General Insurance',
    insuranceUpTo: '2028-04-27',
    rtoNocIssued: 'false',
    manufacturingMonthYr: '03/2025',
    fitnessUpTo: '2040-04-28',
    taxUpTo: '2040-04-28',
    vehicleClassDesc: 'MOTOR CAR',
    registrationNumber: PLATE,
    modelImageUrl:
      'https://d2qgtf3plb6zbp.cloudfront.net/qa/super-app/superapp-orbit/car-color-images/2024/07/15/19dba0ad-9484-4720-bb75-2693fa59a748-51~511.png',
    seatCap: '5',
    insurancePolicyNo: 'OG-26-1021-1825-00004416',
    isCommercial: null,
    isCommercialFrachiseRegion: false,
    updatedAt: '2026-12-30 17:41:05',
    brand: { make_id: 51, make_display: 'KIA' },
    model: { bodyType: null, model_id: 511, model_display: 'SONET' },
    year: { year_id: 61752, year: '2025' },
    regn_year: '2025',
    states: { state_id: 1, state_code: 'DL', state_name: 'Delhi' },
    RTO: { rto_detail_id: 38, rto_code: 'DL-02', city_id: 2 },
    rc_model: 'SONET',
    full_details: null,
    rc_owner_name: 'ASHUTOSH KUMAR',
    rc_owner_name_masked: 'A*H*T*S* *U*A*',
    rc_vh_class_desc: 'MOTOR CAR',
    rc_owner_sr: '1',
    ds_details: null,
  },
  success: true,
};

const mockResponse = (overrides: Partial<{ ok: boolean; status: number; statusText: string; json: any }> = {}): any => ({
  ok: true,
  status: 200,
  statusText: 'OK',
  json: async () => SAMPLE_RAW_RESPONSE,
  ...overrides,
});

const setCars24Env = (overrides: Record<string, string> = {}): void => {
  process.env.CARS24_BASE_URL = BASE_URL;
  process.env.CARS24_X_BASIC_A = TEST_CREDENTIAL;
  process.env.CARS24_ORIGIN_SOURCE = 'c2b-website';
  process.env.CARS24_YEAR_MONTH = YEAR_MONTH;
  process.env.CARS24_TIMEOUT_MS = '2000';
  process.env.CARS24_MAX_RETRIES = '2';
  process.env.CARS24_RETRY_DELAY_MS = '0';
  Object.entries(overrides).forEach(([key, value]) => {
    process.env[key] = value;
  });
};

const clearCars24Env = (): void => {
  delete process.env.CARS24_BASE_URL;
  delete process.env.CARS24_X_BASIC_A;
  delete process.env.CARS24_ORIGIN_SOURCE;
  delete process.env.CARS24_YEAR_MONTH;
  delete process.env.CARS24_TIMEOUT_MS;
  delete process.env.CARS24_MAX_RETRIES;
  delete process.env.CARS24_RETRY_DELAY_MS;
};

const collectKeys = (value: any, keys: Set<string> = new Set()): Set<string> => {
  if (!value || typeof value !== 'object') return keys;
  Object.entries(value).forEach(([key, nested]) => {
    keys.add(key);
    collectKeys(nested, keys);
  });
  return keys;
};

beforeEach(() => {
  mockFetch.mockReset();
  setCars24Env();
});

afterAll(() => {
  clearCars24Env();
});

describe('cars24 constants', () => {
  it('builds required auth and origin headers with static frontend headers', () => {
    const headers = getCars24Headers({ xBasicA: TEST_CREDENTIAL });
    expect(headers).toEqual({
      accept: 'application/json',
      platform: 'seller',
      device_category: 'WebApp',
      x_basic_a: TEST_CREDENTIAL,
      origin_source: 'c2b-website',
    });
  });

  it('allows overriding origin_source', () => {
    expect(getCars24Headers({ xBasicA: TEST_CREDENTIAL, originSource: 'custom-source' }).origin_source).toBe(
      'custom-source'
    );
  });

  it('builds the YYYY-MM/vehicle-number/{registrationNumber} path with normalization', () => {
    expect(buildCars24VehicleNumberPath('dl-2c b f 6137', YEAR_MONTH)).toBe(
      `/v1/${YEAR_MONTH}/vehicle-number/DL2CBF6137`
    );
    expect(normalizeCars24RegistrationNumber('  dl2cbf6137  ')).toBe('DL2CBF6137');
  });

  it('defaults the path segment to the current year-month', () => {
    expect(buildCars24VehicleNumberPath(PLATE)).toBe(
      `/v1/${getCurrentCars24YearMonth()}/vehicle-number/${PLATE}`
    );
    expect(buildCars24VehicleNumberPath(PLATE, 'invalid')).toBe(
      `/v1/${getCurrentCars24YearMonth()}/vehicle-number/${PLATE}`
    );
  });
});

describe('Cars24ApiService.fetchVehicleDetails', () => {
  it('calls exact URL with required headers using native fetch', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse());
    const service = new Cars24ApiService();
    const result = await service.fetchVehicleDetails('dl 2cbf 6137');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe(`${BASE_URL}/v1/${YEAR_MONTH}/vehicle-number/${PLATE}`);
    expect(options.method).toBe('GET');
    expect(options.headers).toEqual(
      expect.objectContaining({
        x_basic_a: TEST_CREDENTIAL,
        origin_source: 'c2b-website',
      })
    );
    expect(options.signal).toBeDefined();
    expect(result).toEqual(SAMPLE_RAW_RESPONSE);
  });

  it('uses default base URL and current YYYY-MM when not overridden', async () => {
    setCars24Env({ CARS24_BASE_URL: '', CARS24_YEAR_MONTH: '' });
    mockFetch.mockResolvedValueOnce(mockResponse());
    await new Cars24ApiService().fetchVehicleDetails(PLATE);
    expect(mockFetch.mock.calls[0][0]).toBe(
      `${CARS24_BASE_URL}/v1/${getCurrentCars24YearMonth()}/vehicle-number/${PLATE}`
    );
  });

  it('throws NOT_CONFIGURED without calling fetch when x_basic_a is missing', async () => {
    setCars24Env({ CARS24_X_BASIC_A: '' });
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      name: 'Cars24ApiError',
      code: 'NOT_CONFIGURED',
      statusCode: 503,
      isRetryable: false,
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('maps 401 to AUTH_FAILED without retrying', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 401, statusText: 'Unauthorized', json: async () => ({ message: 'Unauthorized' }) }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'AUTH_FAILED',
      statusCode: 401,
      isAuthError: true,
      isRetryable: false,
      message: 'Unauthorized',
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('maps 400 to BAD_REQUEST without retrying', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 400, statusText: 'Bad Request', json: async () => ({ message: 'Missing origin_source' }) }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      statusCode: 400,
      isValidationError: true,
      isRetryable: false,
      message: 'Missing origin_source',
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('maps 404 to NOT_FOUND without retrying', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 404, statusText: 'Not Found', json: async () => ({}) }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
      isNotFound: true,
      isRetryable: false,
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('maps 429 to RATE_LIMITED and retries transient failures', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 429, statusText: 'Too Many Requests', json: async () => ({ message: 'Rate limit' }) }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      statusCode: 429,
      isRetryable: true,
    });
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('retries 5xx and succeeds on a subsequent attempt', async () => {
    mockFetch
      .mockResolvedValueOnce(mockResponse({ ok: false, status: 503, statusText: 'Service Unavailable', json: async () => ({ message: 'Down' }) }))
      .mockResolvedValueOnce(mockResponse());
    const result = await new Cars24ApiService().fetchVehicleDetails(PLATE);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(result.success).toBe(true);
  });

  it('maps timeout (AbortError) to TIMEOUT and retries', async () => {
    const abortError: any = new Error('aborted');
    abortError.name = 'AbortError';
    mockFetch.mockRejectedValue(abortError);
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'TIMEOUT',
      statusCode: 504,
      isRetryable: true,
    });
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('maps network failures to NETWORK_ERROR', async () => {
    setCars24Env({ CARS24_MAX_RETRIES: '0' });
    mockFetch.mockRejectedValue(new Error('socket hang up'));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      statusCode: 502,
      message: 'Network error contacting Cars24 API: socket hang up',
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('maps non-JSON 200 responses to INVALID_RESPONSE', async () => {
    setCars24Env({ CARS24_MAX_RETRIES: '0' });
    mockFetch.mockResolvedValueOnce(mockResponse({ json: async () => { throw new Error('Unexpected token <'); } }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      statusCode: 502,
    });
  });

  it('maps embedded success:false error payloads', async () => {
    mockFetch.mockResolvedValue(mockResponse({ json: async () => ({ success: false, status: '404', message: 'Not found' }) }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('maps 200 with null detail to NOT_FOUND', async () => {
    mockFetch.mockResolvedValue(mockResponse({ json: async () => ({ success: true, status: '200', detail: null }) }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('redacts the credential from provider error messages', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 401, statusText: 'Unauthorized', json: async () => ({ message: `Invalid ${TEST_CREDENTIAL}` }) }));
    await expect(new Cars24ApiService().fetchVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'AUTH_FAILED',
      message: `Invalid [REDACTED]`,
    });
  });

  it('exposes a lazy singleton', () => {
    expect(getCars24ApiService()).toBe(getCars24ApiService());
    expect(getCars24ApiService()).toBeInstanceOf(Cars24ApiService);
  });
});

describe('Cars24DataMapper', () => {
  it('maps the full Cars24 response into the domain model with no raw field names', () => {
    const domain = Cars24DataMapper.toVehicleNumberDetails(SAMPLE_RAW_RESPONSE);
    expect(domain).toMatchObject({
      plate_number: PLATE,
      registered_location: 'I P ESTATE, DELHI',
      pollution_certificate_expiry: '2026-04-28',
      certificate_status: 'ACTIVE',
      unladen_weight: null,
      is_hypothecated: true,
      financier_name: 'State Bank of India',
      vehicle_segment: 'LMV',
      fuel_label: null,
      fuel_description_raw: 'PETROL/ETHANOL',
      initial_registration_date: '2025-04-29',
      exterior_color: 'CLEAR WHITE',
      emission_norms_label: 'BHARAT STAGE VI',
      insurer_name: 'Bajaj General Insurance',
      insurance_expiry_date: '2028-04-27',
      is_noc_issued: false,
      manufacture_month_year: '03/2025',
      fitness_expiry_date: '2040-04-28',
      road_tax_expiry_date: '2040-04-28',
      vehicle_class_label: 'MOTOR CAR',
      seating_capacity: 5,
      insurance_policy_number: 'OG-26-1021-1825-00004416',
      is_commercial_vehicle: null,
      is_commercial_franchise_region: false,
      record_updated_at: '2026-12-30 17:41:05',
      registration_year: '2025',
      certificate_model_name: 'SONET',
      owner_full_name: 'ASHUTOSH KUMAR',
      owner_masked_name: 'A*H*T*S* *U*A*',
      certificate_vehicle_class: 'MOTOR CAR',
      owner_sequence_number: '1',
      make_model_variant: {
        make_code_id: 51,
        model_code_id: 511,
        variant_code_id: 13062,
        make_name: 'KIA',
        model_name: 'SONET',
        variant_name: 'GTX PLUS 1.0 TURBO PETROL DCT',
        fuel_name: 'Petrol',
        gearbox_name: 'AT',
      },
      make_summary: { make_code_id: 51, make_name: 'KIA' },
      model_summary: { body_style: null, model_code_id: 511, model_name: 'SONET' },
      model_year_summary: { year_identifier: 61752, model_year: '2025' },
      registration_authority: {
        state_identifier: 1,
        state_short_code: 'DL',
        state_label: 'Delhi',
        rto_identifier: 38,
        rto_short_code: 'DL-02',
        city_identifier: 2,
      },
    });

    const domainKeys = collectKeys(domain);
    const rawKeys = collectKeys(SAMPLE_RAW_RESPONSE.detail);
    const leaked = [...rawKeys].filter((key) => domainKeys.has(key));
    expect(leaked).toEqual([]);
  });

  it('handles empty detail and uses the fallback plate number', () => {
    const domain = Cars24DataMapper.toVehicleNumberDetails({ success: true, detail: {} }, PLATE);
    expect(domain.plate_number).toBe(PLATE);
    expect(domain.make_model_variant).toBeNull();
    expect(domain.registration_authority).toBeNull();
    expect(domain.is_noc_issued).toBeNull();
    expect(domain.seating_capacity).toBeNull();
  });

  it('parses string boolean flags', () => {
    const domain = Cars24DataMapper.toVehicleNumberDetails({
      detail: { rtoNocIssued: 'true', seatCap: 7 },
    });
    expect(domain.is_noc_issued).toBe(true);
    expect(domain.seating_capacity).toBe(7);
  });
});

describe('VehicleDetailsLookupService (ACL bridge)', () => {
  it('normalizes input and returns the domain model', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse());
    const details = await getVehicleDetails('  dl2cbf-6137  ');

    expect(mockFetch.mock.calls[0][0]).toBe(`${BASE_URL}/v1/${YEAR_MONTH}/vehicle-number/${PLATE}`);
    expect(details.plate_number).toBe(PLATE);
    expect(details.make_summary?.make_name).toBe('KIA');
    expect(collectKeys(details).has('vehicleMmv')).toBe(false);
  });

  it('rejects invalid registration numbers with a typed domain error', async () => {
    await expect(new VehicleDetailsLookupService().getVehicleDetails('NOT-A-PLATE')).rejects.toMatchObject({
      name: 'VehicleLookupError',
      code: 'INVALID_REGISTRATION_NUMBER',
      statusCode: 400,
    });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('maps provider 401 to PROVIDER_AUTHENTICATION_FAILED', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 401, json: async () => ({ message: 'Unauthorized' }) }));
    await expect(getVehicleDetails(PLATE)).rejects.toBeInstanceOf(VehicleLookupError);
    await expect(getVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'PROVIDER_AUTHENTICATION_FAILED',
      statusCode: 502,
    });
  });

  it('maps provider 404 to VEHICLE_NOT_FOUND', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 404, statusText: 'Not Found', json: async () => ({}) }));
    await expect(getVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'VEHICLE_NOT_FOUND',
      statusCode: 404,
    });
  });

  it('maps provider 429 to PROVIDER_RATE_LIMITED', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 429, json: async () => ({}) }));
    await expect(getVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'PROVIDER_RATE_LIMITED',
      statusCode: 429,
    });
  });

  it('maps provider 5xx to PROVIDER_UNAVAILABLE', async () => {
    mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 502, json: async () => ({}) }));
    await expect(getVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      statusCode: 502,
    });
  });

  it('maps provider timeout to PROVIDER_TIMEOUT', async () => {
    const abortError: any = new Error('aborted');
    abortError.name = 'AbortError';
    mockFetch.mockRejectedValue(abortError);
    await expect(getVehicleDetails(PLATE)).rejects.toMatchObject({
      code: 'PROVIDER_TIMEOUT',
      statusCode: 504,
    });
  });
});

import { connectDatabase, disconnectDatabase } from '../config/database';
import Vehicle from '../models/Vehicle.model';
import Brand from '../models/Brand.model';
import User from '../models/User.model';

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const makeImage = (url: string, tag: 'FRONT' | 'BACK' | 'SIDE' | 'INTERIOR', isPrimary = false) => ({
  url,
  tag,
  order: isPrimary ? 0 : 1,
  isPrimary,
});

const vehicles = [
  {
    brandName: 'Citroen',
    model: 'eC3',
    variant: 'Feel',
    category: 'PASSENGER_CAR',
    usageType: 'PRIVATE',
    manufacturingYear: 2024,
    color: 'Polar White',
    fuelType: 'ELECTRIC',
    transmission: 'AUTOMATIC',
    kmDriven: 12000,
    ownerCount: '1ST',
    seats: 5,
    price: 825000,
    isPriceNegotiable: true,
    isRateOnRequest: false,
    description: '2024 Citroen eC3 Feel electric hatchback with 29.2 kWh battery, automatic transmission, comfortable cabin and modern infotainment. Well maintained and suitable for city driving.',
    features: ['Touchscreen Infotainment', 'Apple CarPlay', 'Android Auto', 'Reverse Parking Sensors', 'Digital Instrument Cluster', 'Fast Charging', 'Power Windows', 'Air Conditioning'],
    highlights: ['Electric Vehicle', 'Low Running Cost', 'First Owner', 'Low Kilometres'],
    images: [makeImage('https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Citro%C3%ABn_%C3%AB-C3.jpg/1200px-Citro%C3%ABn_%C3%AB-C3.jpg', 'FRONT', true)],
    status: 'ACTIVE',
    isFeatured: false,
    accidentHistory: 'NONE',
    floodDamage: false,
    serviceHistoryAvailable: true,
    tyreCondition: 'GOOD',
    isInspected: false,
    locationState: 'Gujarat',
    locationCity: 'Ahmedabad',
    locationPincode: '380001',
    sellerType: 'INDIVIDUAL',
    warranty: { type: 'NONE' },
  },
  {
    brandName: 'Maruti Suzuki',
    model: 'Dzire',
    variant: 'VXI',
    category: 'PASSENGER_CAR',
    usageType: 'PRIVATE',
    manufacturingYear: 2018,
    color: 'Pearl Arctic White',
    fuelType: 'PETROL',
    transmission: 'MANUAL',
    kmDriven: 62000,
    ownerCount: '1ST',
    seats: 5,
    price: 420000,
    isPriceNegotiable: true,
    isRateOnRequest: false,
    description: '2018 Maruti Suzuki Swift Dzire VXi petrol sedan with reliable performance, spacious cabin, comfortable seating and excellent fuel efficiency. Well maintained family car.',
    features: ['Power Steering', 'Power Windows', 'Air Conditioning', 'Central Locking', 'Front Power Windows', 'Adjustable Steering', 'Rear Defogger'],
    highlights: ['First Owner', 'Well Maintained', 'Fuel Efficient', 'Family Sedan'],
    images: [
      makeImage('https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Maruti_Suzuki_Dzire_VXi_VVT.jpg/1200px-Maruti_Suzuki_Dzire_VXi_VVT.jpg', 'FRONT', true),
      makeImage('https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Maruti_Suzuki_Dzire_VXi_VVT_%28rear%29.jpg/1200px-Maruti_Suzuki_Dzire_VXi_VVT_%28rear%29.jpg', 'BACK', false),
    ],
    status: 'ACTIVE',
    isFeatured: false,
    accidentHistory: 'NONE',
    floodDamage: false,
    serviceHistoryAvailable: true,
    tyreCondition: 'GOOD',
    isInspected: false,
    locationState: 'Gujarat',
    locationCity: 'Ahmedabad',
    locationPincode: '380001',
    sellerType: 'INDIVIDUAL',
    warranty: { type: 'NONE' },
  },
  {
    brandName: 'Maruti Suzuki',
    model: 'Ertiga',
    variant: 'VXI',
    category: 'PASSENGER_CAR',
    usageType: 'PRIVATE',
    manufacturingYear: 2024,
    color: 'Pearl Arctic White',
    fuelType: 'PETROL',
    transmission: 'MANUAL',
    kmDriven: 25000,
    ownerCount: '1ST',
    seats: 7,
    price: 950000,
    isPriceNegotiable: true,
    isRateOnRequest: false,
    description: '2024 Maruti Suzuki Ertiga VXi petrol MPV with spacious 7-seater configuration, comfortable interiors, powerful 1.5L engine and excellent family practicality. Well maintained vehicle.',
    features: ['Touchscreen Infotainment', 'Apple CarPlay', 'Android Auto', 'Rear AC Vents', 'Power Steering', 'Power Windows', 'Central Locking', 'Dual Airbags', 'ABS with EBD', 'Parking Sensors'],
    highlights: ['7 Seater', 'First Owner', 'Family Car', 'Spacious Interior', 'Low Kilometres'],
    images: [makeImage('https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/Maruti_Suzuki_Ertiga%283%29.jpg/1200px-Maruti_Suzuki_Ertiga%283%29.jpg', 'FRONT', true)],
    status: 'ACTIVE',
    isFeatured: false,
    accidentHistory: 'NONE',
    floodDamage: false,
    serviceHistoryAvailable: true,
    tyreCondition: 'GOOD',
    isInspected: false,
    locationState: 'Gujarat',
    locationCity: 'Ahmedabad',
    locationPincode: '380001',
    sellerType: 'INDIVIDUAL',
    warranty: { type: 'NONE' },
  },
];

export async function runDemoVehicleSeed(): Promise<number> {
  await connectDatabase();

  const admin = await User.findOne({ role: 'ADMIN' });
  if (!admin) {
    throw new Error('No admin user found. Run the admin seed first.');
  }

  const brands = await Brand.find({ name: { $in: vehicles.map((v) => v.brandName) } }).lean();
  const brandMap = new Map(brands.map((brand) => [brand.name, brand._id]));

  let inserted = 0;

  for (const item of vehicles) {
    const brandId = brandMap.get(item.brandName);
    if (!brandId) {
      console.warn(`Skipping ${item.brandName} ${item.model}: brand not found.`);
      continue;
    }

    const slug = slugify(`${item.manufacturingYear} ${item.brandName} ${item.model} ${item.locationCity}`);
    const existing = await Vehicle.findOne({ slug });
    if (existing) {
      console.log(`Vehicle already exists: ${slug}`);
      continue;
    }

    await Vehicle.create({
      ...item,
      brand: brandId,
      brandName: item.brandName,
      slug,
      createdBy: admin._id,
      views: 0,
      isFeatured: !!item.isFeatured,
      warranty: item.warranty ?? { type: 'NONE' },
    });

    inserted += 1;
  }

  return inserted;
}

if (require.main === module) {
  (async () => {
    try {
      const inserted = await runDemoVehicleSeed();
      console.log(`Inserted ${inserted} demo vehicles.`);
    } catch (error) {
      console.error('Demo vehicle seed failed:', error);
      process.exitCode = 1;
    } finally {
      await disconnectDatabase();
    }
  })();
}

export default runDemoVehicleSeed;

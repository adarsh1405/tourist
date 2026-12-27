export interface PriceBand {
    price: number;
    minimumPrice: number;
}

export interface BasePackage {
    name: string;
    description: string;
    basePricePerPerson: number;
    duration: number;
    inclusions: string[];
    dailyKilometres: number[];
    dailyHours: number[];
    includedMealDays: number;
    adultActivities: PriceBand;
    childActivities: PriceBand;
    groupActivity: PriceBand;
    activityCapacity: number;
    tollsAndParking: PriceBand;
    dailyActivities: string[][];
    dailyOptions: string[][];
}

export interface ActivityRate {
    hours: number;
    extraKilometres: number;
    capacity: number;
    adult: PriceBand;
    child: PriceBand;
    group: PriceBand;
    /** What removing an included activity takes off the price; rounded down so margins hold. */
    credit: { adult: PriceBand; child: PriceBand; group: PriceBand };
}

export interface AccommodationOption {
    name: string;
    pricePerNight: number;
    description: string;
    category: string;
    amenities: string[];
    roomRate: PriceBand;
    extraBedRate: PriceBand;
}

export interface MealOption {
    name: string;
    pricePerDay: number;
    description: string;
    adultRate: PriceBand;
    childRate: PriceBand;
}

export interface TransportOption {
    name: string;
    pricePerDay: number;
    description: string;
    capacity: number;
    features: string[];
    includedKmPerDay: number;
    includedHoursPerDay: number;
    dayRate: PriceBand;
    extraKmRate: PriceBand;
    extraHourRate: PriceBand;
    overnightRate: PriceBand;
}

export interface AddOnService {
    name: string;
    price?: number;
    pricePerDay?: number;
    description: string;
    unit: 'day' | 'trip';
    capacity: number;
    rate: PriceBand;
}

export interface Destination {
    name: string;
    description: string;
    activities: Record<string, ActivityRate>;
    availablePackages: Record<string, BasePackage>;
    accommodationOptions: Record<string, AccommodationOption>;
    mealOptions: Record<string, MealOption>;
    addOnServices: Record<string, AddOnService>;
    transportOptions: Record<string, TransportOption>;
    coordination: { perTrip: PriceBand; perTravellerDay: PriceBand };
}

export interface SeasonalPricing {
    name: string;
    accommodationMultiplier: number;
    transportMultiplier: number;
    description: string;
}

export interface GroupDiscount {
    name: string;
    multiplier: number;
}

export interface Coupon {
    code: string;
    name: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    isActive: boolean;
    minAmount?: number;
    maxDiscount?: number;
    expiryDate?: string;
}

export interface PricingConfig {
    pricingPolicy: { roundTo: number; referenceAdults: number; version: number };
    destinations: Record<string, Destination>;
    seasonalPricing: Record<string, SeasonalPricing>;
    groupDiscounts: Record<string, GroupDiscount>;
    coupons?: Record<string, Coupon>;
}

export interface BookingSelection {
    destination: string;
    selectedPackages: string[];
    accommodation: string;
    meals: string;
    addOns: string[];
    numberOfPeople: number;
    numberOfChildren: number;
    numberOfRooms: number;
    startDate: string;
    season: string;
    appliedCoupon?: string;
    cab?: string;
    /** Itinerary changes as `packageId/dayIndex/activityId`. */
    removedActivities?: string[];
    addedActivities?: string[];
}

export interface TripCharges {
    basePackagePrice: number;
    accommodationPrice: number;
    transportPrice: number;
    mealPrice: number;
    addOnPrice: number;
    coordinationPrice: number;
}

export interface PriceBreakdown extends TripCharges {
    vehicleCount: number;
    subtotal: number;
    seasonalAdjustment: number;
    roundingAdjustment: number;
    groupDiscount: number;
    couponDiscount: number;
    requestedGroupDiscount: number;
    requestedCouponDiscount: number;
    discountLimited: boolean;
    minimumTotal: number;
    finalTotal: number;
    pricePerPerson: number;
    roomDetails: {
        totalRooms: number;
        extraBeds: number;
        nights: number;
    };
    routeDetails: {
        totalKilometres: number;
        extraKilometresPerVehicle: number;
        extraHoursPerVehicle: number;
        mealDays: number;
    };
}

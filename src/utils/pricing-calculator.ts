import type { PricingConfig, BookingSelection, PriceBand, PriceBreakdown, TripCharges } from '../types/booking';
import { isValidDate, localDate } from './dates';

export function roundUp(amount: number, step: number) {
    if (amount === 0) return 0;
    return Math.ceil((amount - 1e-8) / step) * step;
}

export function referenceSelection(packageId: string): BookingSelection {
    return {
        destination: 'puri', selectedPackages: [packageId], accommodation: 'none',
        meals: 'included', addOns: [], numberOfPeople: 2, numberOfChildren: 0,
        numberOfRooms: 1, startDate: '2030-03-15', season: 'normal', cab: 'sedan',
    };
}

export function tripQuantities(config: PricingConfig, selection: BookingSelection) {
    const destination = config.destinations[selection.destination];
    const packages = selection.selectedPackages.map(id => destination.availablePackages[id]);
    const days = packages.reduce((sum, pkg) => sum + pkg.duration, 0);
    const nights = Math.max(0, days - 1);
    const travellers = selection.numberOfPeople + selection.numberOfChildren;
    const cab = destination.transportOptions[selection.cab || 'sedan'];
    const kilometres = packages.flatMap(pkg => pkg.dailyKilometres);
    const hours = packages.flatMap(pkg => pkg.dailyHours);
    return {
        packages, days, nights, travellers, cab,
        rooms: nights ? selection.numberOfRooms : 0,
        extraBeds: nights ? Math.max(0, travellers - selection.numberOfRooms * 2) : 0,
        vehicles: Math.ceil(travellers / cab.capacity),
        totalKilometres: kilometres.reduce((sum, km) => sum + km, 0),
        extraKilometres: kilometres.reduce((sum, km) => sum + Math.max(0, km - cab.includedKmPerDay), 0),
        extraHours: hours.reduce((sum, hours) => sum + Math.max(0, hours - cab.includedHoursPerDay), 0),
        mealDays: selection.meals === 'included' ? packages.reduce((sum, pkg) => sum + pkg.includedMealDays, 0) : days,
    };
}

export function calculateCharges(config: PricingConfig, selection: BookingSelection, field: keyof PriceBand): TripCharges {
    const destination = config.destinations[selection.destination];
    const q = tripQuantities(config, selection);
    const stay = destination.accommodationOptions[selection.accommodation];
    const meals = destination.mealOptions[selection.meals];
    return {
        basePackagePrice: q.packages.reduce((sum, pkg) => sum +
            pkg.adultActivities[field] * selection.numberOfPeople +
            pkg.childActivities[field] * selection.numberOfChildren +
            pkg.groupActivity[field] * Math.ceil(q.travellers / pkg.activityCapacity), 0),
        accommodationPrice: q.nights * (stay.roomRate[field] * q.rooms + stay.extraBedRate[field] * q.extraBeds),
        transportPrice: q.vehicles * (
            q.cab.dayRate[field] * q.days +
            q.cab.extraKmRate[field] * q.extraKilometres +
            q.cab.extraHourRate[field] * q.extraHours +
            q.cab.overnightRate[field] * q.nights +
            q.packages.reduce((sum, pkg) => sum + pkg.tollsAndParking[field], 0)
        ),
        mealPrice: q.mealDays * (meals.adultRate[field] * selection.numberOfPeople + meals.childRate[field] * selection.numberOfChildren),
        addOnPrice: selection.addOns.reduce((sum, id) => {
            const addon = destination.addOnServices[id];
            return sum + addon.rate[field] * (addon.unit === 'day' ? q.days : 1) * Math.ceil(q.travellers / addon.capacity);
        }, 0),
        coordinationPrice: destination.coordination.perTrip[field] + destination.coordination.perTravellerDay[field] * q.travellers * q.days,
    };
}

export function chargeTotal(charges: TripCharges) {
    return Object.values(charges).reduce((sum, value) => sum + value, 0);
}

export class PricingCalculator {
    constructor(private config: PricingConfig) {}

    validateSelection(selection: BookingSelection) {
        if (!Object.hasOwn(this.config.destinations, selection.destination)) throw new Error('Invalid destination.');
        const destination = this.config.destinations[selection.destination];
        if (!isValidDate(selection.startDate)) throw new Error('Choose a valid travel date.');
        if (!Number.isInteger(selection.numberOfPeople) || selection.numberOfPeople < 1 || selection.numberOfPeople > 50 ||
            !Number.isInteger(selection.numberOfChildren) || selection.numberOfChildren < 0 || selection.numberOfChildren > 20 ||
            !Number.isInteger(selection.numberOfRooms) || selection.numberOfRooms < 1 || selection.numberOfRooms > 24) {
            throw new Error('Enter valid traveller and room counts.');
        }
        if (!selection.selectedPackages.length || new Set(selection.selectedPackages).size !== selection.selectedPackages.length ||
            selection.selectedPackages.some(id => !Object.hasOwn(destination.availablePackages, id))) {
            throw new Error('Choose valid, unique packages.');
        }
        if (!Object.hasOwn(destination.accommodationOptions, selection.accommodation) ||
            !Object.hasOwn(destination.mealOptions, selection.meals) ||
            selection.addOns.some(id => !Object.hasOwn(destination.addOnServices, id)) ||
            new Set(selection.addOns).size !== selection.addOns.length) {
            throw new Error('One of your selected options is no longer available. Choose your stay, meals and extras again.');
        }
        if (selection.cab !== undefined && !Object.hasOwn(destination.transportOptions, selection.cab)) {
            throw new Error('Choose an available cab.');
        }
        const q = tripQuantities(this.config, selection);
        if (q.nights && q.rooms * 3 < q.travellers) {
            throw new Error('Choose enough rooms for a maximum of three guests per room.');
        }
    }

    calculatePrice(selection: BookingSelection): PriceBreakdown {
        this.validateSelection(selection);
        const q = tripQuantities(this.config, selection);
        const charges = calculateCharges(this.config, selection, 'price');
        const floorCharges = calculateCharges(this.config, selection, 'minimumPrice');
        const seasonal = this.config.seasonalPricing[this.getSeason(selection.startDate)];
        const subtotal = chargeTotal(charges);
        const seasonalAdjustment = charges.accommodationPrice * (seasonal.accommodationMultiplier - 1) +
            charges.transportPrice * (seasonal.transportMultiplier - 1);
        const step = this.config.pricingPolicy.roundTo;
        const beforeDiscount = roundUp(subtotal + seasonalAdjustment, step);
        const minimumTotal = roundUp(chargeTotal(floorCharges) +
            floorCharges.accommodationPrice * (seasonal.accommodationMultiplier - 1) +
            floorCharges.transportPrice * (seasonal.transportMultiplier - 1), step);
        const groupKey = q.travellers >= 16 ? '16+' : q.travellers >= 9 ? '9-15' : q.travellers >= 5 ? '5-8' : '2-4';
        const requestedGroupDiscount = beforeDiscount * (1 - this.config.groupDiscounts[groupKey].multiplier);
        // Apply both offers from the same remaining allowance, in whole quote increments.
        const cappedDiscount = (requested: number, allowance: number) =>
            Math.floor((Math.min(requested, Math.max(0, allowance)) + 1e-8) / step) * step;
        const groupDiscount = cappedDiscount(requestedGroupDiscount, beforeDiscount - minimumTotal);
        const afterGroup = beforeDiscount - groupDiscount;
        const requestedCouponDiscount = this.couponDiscount(selection.appliedCoupon, afterGroup);
        const couponDiscount = cappedDiscount(requestedCouponDiscount, afterGroup - minimumTotal);
        const finalTotal = afterGroup - couponDiscount;
        const discountLimited = requestedGroupDiscount > groupDiscount + .01 || requestedCouponDiscount > couponDiscount + .01;
        return {
            ...charges, subtotal, seasonalAdjustment,
            roundingAdjustment: beforeDiscount - subtotal - seasonalAdjustment,
            groupDiscount, couponDiscount, requestedGroupDiscount, requestedCouponDiscount, discountLimited,
            minimumTotal, finalTotal, pricePerPerson: finalTotal / q.travellers, vehicleCount: q.vehicles,
            roomDetails: { totalRooms: q.rooms, extraBeds: q.extraBeds, nights: q.nights },
            routeDetails: { totalKilometres: q.totalKilometres, extraKilometresPerVehicle: q.extraKilometres, extraHoursPerVehicle: q.extraHours, mealDays: q.mealDays },
        };
    }

    private couponDiscount(code: string | undefined, amount: number) {
        if (!code) return 0;
        const coupon = this.config.coupons && Object.hasOwn(this.config.coupons, code) ? this.config.coupons[code] : undefined;
        if (!coupon || !coupon.isActive) throw new Error('This coupon is invalid or no longer active.');
        if (coupon.expiryDate && coupon.expiryDate < localDate()) throw new Error('This coupon has expired.');
        if (coupon.minAmount && amount < coupon.minAmount) {
            throw new Error(`This coupon requires at least INR ${coupon.minAmount} after seasonal and group adjustments. Remove it or change your selection.`);
        }
        const discount = coupon.discountType === 'percentage' ? amount * coupon.discountValue / 100 : coupon.discountValue;
        return Math.min(discount, coupon.maxDiscount ?? Infinity, amount);
    }

    getSeason(date: string) {
        if (!isValidDate(date)) throw new Error('Choose a valid travel date.');
        const month = Number(date.slice(5, 7));
        if (month >= 10 || month <= 2) return 'peak';
        if (month >= 7 && month <= 8) return 'off';
        return 'normal';
    }
}

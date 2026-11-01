import { dataStore } from '../data/store';
import { Unit } from '../models/types';

export interface PincodeLookupResult {
  pincode: string;
  localities: string[];
  unit: Unit;
  mockNotice: string;
}

export class GeoService {
  private static PINCODE_DIRECTORY: Record<string, { localities: string[]; unitId: string }> = {
    '302004': {
      localities: ['Adarsh Nagar', 'Tilak Nagar', 'Raja Park', 'Govind Marg'],
      unitId: 'unit-jaipur-1',
    },
    '302015': {
      localities: ['Bapu Nagar', 'Tonk Phatak', 'Gandhi Nagar', 'Doctors Colony'],
      unitId: 'unit-jaipur-1',
    },
    '302017': {
      localities: ['Malviya Nagar', 'Jagatpura', 'Pratap Nagar'],
      unitId: 'unit-jaipur-1',
    },
    '302021': {
      localities: ['Vaishali Nagar', 'Chitrakoot', 'Hanuman Nagar', 'Amrapali Circle'],
      unitId: 'unit-jaipur-1',
    },
    '110017': {
      localities: ['Malviya Nagar', 'Saket', 'Hauz Khas', 'Panchsheel Park'],
      unitId: 'unit-delhi-1',
    },
  };

  public static lookupPincode(pincode: string): PincodeLookupResult {
    if (!pincode || !/^\d{6}$/.test(pincode)) {
      const err: any = new Error('Pincode must be a 6-digit numeric string.');
      err.statusCode = 400;
      throw err;
    }

    const entry = this.PINCODE_DIRECTORY[pincode];

    if (entry) {
      const unit = dataStore.getUnitById(entry.unitId) || {
        id: entry.unitId,
        name: 'Assigned Unit',
        city: 'Jaipur',
        state: 'Rajasthan',
      };

      return {
        pincode,
        localities: entry.localities,
        unit,
        mockNotice: 'Mock sample directory data, not verified with India Post.',
      };
    }

    // Dynamic fallback for any 6-digit PIN in demo
    const isDelhi = pincode.startsWith('11');
    const unitId = isDelhi ? 'unit-delhi-1' : 'unit-jaipur-1';
    const unit = dataStore.getUnitById(unitId) || {
      id: unitId,
      name: isDelhi ? 'Delhi South Unit' : 'Jaipur Central Unit',
      city: isDelhi ? 'New Delhi' : 'Jaipur',
      state: isDelhi ? 'Delhi' : 'Rajasthan',
    };

    return {
      pincode,
      localities: ['Main Locality (Sample)', 'East Sector', 'West Sector'],
      unit,
      mockNotice: 'Mock sample directory data, not verified with India Post.',
    };
  }
}


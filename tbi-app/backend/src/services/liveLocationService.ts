/**
 * Live Location & Active Visits Service
 *
 * Implements ephemeral in-memory storage of volunteer locations for active visits,
 * privacy enforcement (coordinate rounding to 4 decimals, exact address suppression,
 * name masking to First name + last initial), rate limiting, access audit logging,
 * and unit-scoped visibility.
 *
 * PRIVACY GUARANTEES (Strict DPDP & TBI Policy):
 * 1. Stored strictly in-memory per active visit.
 * 2. No location trail, no route history.
 * 3. Destroyed immediately upon checkout, cancel, or reset-demo.
 * 4. Coordinates are rounded to 4 decimal places (~11 meters) before storage or return.
 * 5. Coordinates are NEVER written to console, stdout, or persistent logs.
 * 6. Senior full name and exact address are NEVER exposed on the live map.
 */

import { config } from '../config';
import { dataStore } from '../data/store';
import {
  LiveLocation,
  LiveMapAccessLog,
  LiveVisitAdminSummary,
  Visit,
  User,
} from '../models/types';

export class LiveLocationRateLimitError extends Error {
  public status = 429;
  constructor(message = 'Rate limit exceeded. Location updates accepted at most once every 2 seconds.') {
    super(message);
    this.name = 'LiveLocationRateLimitError';
  }
}

export function formatMaskedName(fullName?: string): string {
  if (!fullName) return 'Community Member';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
}

export function roundCoordinate(coord: number): number {
  return Math.round(coord * 10000) / 10000;
}

export class LiveLocationService {
  // In-memory latest position per active visit (visitId -> LiveLocation)
  private static locations: Map<string, LiveLocation> = new Map();

  // In-memory rate limiting tracker (visitId -> timestamp ms of last update)
  private static lastUpdateTimestamps: Map<string, number> = new Map();

  // In-memory access audit logs
  private static accessLogs: LiveMapAccessLog[] = [];

  /**
   * Updates the live location for an active visit.
   * Enforces: active state check, assigned volunteer check, rate limit, and coordinate rounding.
   */
  public static updateLocation(
    visitId: string,
    volunteerId: string,
    lat: number,
    lng: number,
    source: 'simulated' | 'device' = 'simulated'
  ): LiveLocation {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    // 1. Only active visits can share location
    const activeStatuses = ['on_the_way', 'arrived', 'in_progress'];
    if (!activeStatuses.includes(visit.status)) {
      throw new Error(
        `Location sharing is only active during 'on_the_way', 'arrived', or 'in_progress' visits. Current status: '${visit.status}'.`
      );
    }

    // 2. Only the assigned volunteer can update location
    if (visit.volunteerId !== volunteerId) {
      throw new Error('Unauthorized: Volunteer is not assigned to this visit.');
    }

    // 3. Rate limiting (at most once per window, default 2000ms)
    const now = Date.now();
    const lastTimestamp = this.lastUpdateTimestamps.get(visitId) || 0;
    if (now - lastTimestamp < config.liveLocationRateLimitWindowMs) {
      throw new LiveLocationRateLimitError();
    }

    // 4. Validate coordinates
    if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) {
      throw new Error('Invalid coordinates: lat and lng must be valid numbers.');
    }

    // 5. Round to 4 decimal places (~11 meters)
    const roundedLat = roundCoordinate(lat);
    const roundedLng = roundCoordinate(lng);

    // 6. Update rate limit tracker and save latest location
    this.lastUpdateTimestamps.set(visitId, now);

    const liveLoc: LiveLocation = {
      visitId,
      volunteerId,
      lat: roundedLat,
      lng: roundedLng,
      updatedAt: new Date(now).toISOString(),
      source,
    };

    this.locations.set(visitId, liveLoc);
    return liveLoc;
  }

  /**
   * Sets or seeds an initial location without rate limiting (e.g. at transition or test seed).
   */
  public static setInitialLocation(
    visitId: string,
    volunteerId: string,
    lat: number,
    lng: number,
    source: 'simulated' | 'device' = 'simulated'
  ): LiveLocation {
    const roundedLat = roundCoordinate(lat);
    const roundedLng = roundCoordinate(lng);

    const liveLoc: LiveLocation = {
      visitId,
      volunteerId,
      lat: roundedLat,
      lng: roundedLng,
      updatedAt: new Date().toISOString(),
      source,
    };

    this.locations.set(visitId, liveLoc);
    this.lastUpdateTimestamps.set(visitId, Date.now());
    return liveLoc;
  }

  /**
   * Deletes live location when visit finishes or cancels.
   */
  public static deleteLocation(visitId: string): void {
    this.locations.delete(visitId);
    this.lastUpdateTimestamps.delete(visitId);
  }

  /**
   * Retrieves active live visits for the requesting admin.
   * Records an access log, enforces unit scoping and privacy masking.
   */
  public static getLiveVisits(adminUser: {
    id: string;
    name: string;
    role: string;
    unitId: string;
  }): { visits: LiveVisitAdminSummary[]; simulated: boolean; timestamp: string } {
    // 1. Write access log entry
    this.accessLogs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminUnitId: adminUser.unitId,
      action: 'view_live_map',
      timestamp: new Date().toISOString(),
    });

    const activeStatuses = ['on_the_way', 'arrived', 'in_progress'];
    const allVisits = dataStore.getVisits();
    const activeVisits = allVisits.filter((v) => activeStatuses.includes(v.status));

    const summaries: LiveVisitAdminSummary[] = [];
    const now = Date.now();

    for (const v of activeVisits) {
      const vol = dataStore.getUserById(v.volunteerId);
      const senior = dataStore.getUserById(v.seniorId);
      const req = dataStore.getRequestById(v.requestId);

      // Determine visit's unit (from volunteer or senior or request or default)
      const visitUnitId = vol?.unitId || senior?.unitId || 'unit-jaipur-1';

      // 2. Unit scoping: unit_admin sees only their unit; trust_admin sees all
      if (adminUser.role === 'unit_admin' && visitUnitId !== adminUser.unitId) {
        continue;
      }

      // 3. Location & Flags
      const loc = this.locations.get(v.id);
      let signalLost = false;
      if (!loc) {
        signalLost = true;
      } else {
        const lastUpdatedMs = new Date(loc.updatedAt).getTime();
        const diffSeconds = (now - lastUpdatedMs) / 1000;
        if (diffSeconds > config.liveLocationSignalLostSeconds) {
          signalLost = true;
        }
      }

      // Overdue check
      let overdue = false;
      if (v.status === 'in_progress' && v.checkInAt) {
        const elapsedMinutes = (now - new Date(v.checkInAt).getTime()) / (1000 * 60);
        const expectedDuration = v.durationMinutes || 60;
        if (elapsedMinutes > expectedDuration + config.liveLocationOverdueMinutes) {
          overdue = true;
        }
      } else if (v.status === 'on_the_way' && v.startedRouteAt) {
        const routeMinutes = (now - new Date(v.startedRouteAt).getTime()) / (1000 * 60);
        if (routeMinutes > 45) {
          overdue = true;
        }
      }

      // Destination coordinates rounded
      const destLat = v.destinationLat !== undefined ? roundCoordinate(v.destinationLat) : undefined;
      const destLng = v.destinationLng !== undefined ? roundCoordinate(v.destinationLng) : undefined;

      // Approximate area only - NEVER exact address
      const approxArea =
        v.approximateArea || req?.approximateArea || req?.location || 'Jaipur Unit';

      summaries.push({
        visitId: v.id,
        requestId: v.requestId,
        unitId: visitUnitId,
        volunteerId: v.volunteerId,
        volunteerName: formatMaskedName(vol?.name || 'Volunteer'),
        volunteerPhone: vol?.phone || '+91 98765 00000',
        isVolunteerVerified: vol?.verificationStatus === 'verified' || vol?.isVerified === true,
        seniorId: v.seniorId,
        seniorDisplayName: formatMaskedName(senior?.name || v.seniorName || 'Senior'),
        seniorPhone: senior?.phone || '+91 98765 00000',
        service: v.service || 'company',
        status: v.status,
        startedRouteAt: v.startedRouteAt,
        arrivedAt: v.arrivedAt,
        checkInAt: v.checkInAt,
        approximateArea: approxArea,
        destinationLat: destLat,
        destinationLng: destLng,
        currentLocation: loc
          ? {
              lat: loc.lat,
              lng: loc.lng,
              updatedAt: loc.updatedAt,
              source: loc.source,
            }
          : undefined,
        signalLost,
        overdue,
        sos: Boolean(v.sos),
        notes: v.notes,
      });
    }

    return {
      visits: summaries,
      simulated: true,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Sends a check-in push notification to a volunteer.
   * Records access log for the nudge action.
   */
  public static sendNudge(
    adminUser: { id: string; name: string; unitId: string },
    visitId: string
  ): { success: boolean; message: string } {
    const visit = dataStore.getVisitById(visitId);
    if (!visit) {
      throw new Error(`Visit '${visitId}' not found.`);
    }

    // Add notification to volunteer
    dataStore.addNotification({
      id: `notif-nudge-${Date.now()}`,
      userId: visit.volunteerId,
      title: `Check-in nudge from ${adminUser.name || 'Unit Coordinator'}`,
      body: 'Your unit admin is checking in. Please confirm all is well or update your visit status.',
      read: false,
      type: 'checkin_nudge',
      createdAt: new Date().toISOString(),
    });

    // Write access log
    this.accessLogs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      adminId: adminUser.id,
      adminName: adminUser.name,
      adminUnitId: adminUser.unitId,
      volunteerId: visit.volunteerId,
      visitId: visit.id,
      action: 'send_checkin_nudge',
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      message: 'Check-in nudge sent successfully.',
    };
  }

  /**
   * Retrieves access audit logs with role scoping.
   */
  public static getAccessLogs(adminUser: {
    id: string;
    role: string;
    unitId: string;
  }): LiveMapAccessLog[] {
    if (adminUser.role === 'trust_admin') {
      return [...this.accessLogs];
    }
    return this.accessLogs.filter((log) => log.adminUnitId === adminUser.unitId);
  }

  /**
   * Initializes the 4 required seed visits and active mock locations:
   * 1. Jaipur: in_progress, Riya S. (normal, updated 10s ago)
   * 2. Jaipur: on_the_way, Amit P. (SOS flagged)
   * 3. Jaipur: in_progress, Nisha P. (signal lost > 120s ago)
   * 4. Delhi: on_the_way, Pooja M. (unit-scoped to Delhi)
   */
  public static initSeeds(): void {
    const now = Date.now();

    // 1. Jaipur: Riya S. (in_progress, normal)
    const seed1: Visit = {
      id: 'vis-live-1',
      requestId: 'req-live-1',
      volunteerId: 'u-vol-1',
      seniorId: 'u-sen-1',
      seniorName: 'Asha Devi',
      service: 'company',
      status: 'in_progress',
      durationMinutes: 60,
      approximateArea: 'Bapu Nagar, Jaipur',
      destinationLat: 26.892,
      destinationLng: 75.815,
      checkInAt: new Date(now - 20 * 60 * 1000).toISOString(),
      notes: 'Enjoying afternoon reading and conversation',
      sos: false,
      locationSharingEnabled: true,
    };
    this.ensureVisit(seed1);
    this.locations.set('vis-live-1', {
      visitId: 'vis-live-1',
      volunteerId: 'u-vol-1',
      lat: 26.8922,
      lng: 75.8148,
      updatedAt: new Date(now - 10 * 1000).toISOString(), // 10s ago
      source: 'simulated',
    });

    // 2. Jaipur: Amit P. (on_the_way, SOS alert)
    const seedSos: Visit = {
      id: 'vis-live-sos',
      requestId: 'req-live-2',
      volunteerId: 'u-vol-2',
      seniorId: 'u-sen-2',
      seniorName: 'R. Kumar',
      service: 'hospital_visit',
      status: 'on_the_way',
      durationMinutes: 90,
      approximateArea: 'Malviya Nagar, Jaipur',
      destinationLat: 26.853,
      destinationLng: 75.819,
      startedRouteAt: new Date(now - 12 * 60 * 1000).toISOString(),
      notes: 'Hospital escort assistance',
      sos: true,
      sosTriggeredAt: new Date(now - 2 * 60 * 1000).toISOString(),
      locationSharingEnabled: true,
    };
    this.ensureVisit(seedSos);
    this.locations.set('vis-live-sos', {
      visitId: 'vis-live-sos',
      volunteerId: 'u-vol-2',
      lat: 26.858,
      lng: 75.814,
      updatedAt: new Date(now - 30 * 1000).toISOString(), // 30s ago
      source: 'simulated',
    });

    // 3. Jaipur: Nisha P. (in_progress, signal lost > 120s ago)
    const seedLost: Visit = {
      id: 'vis-live-lost',
      requestId: 'req-live-3',
      volunteerId: 'u-vol-nisha',
      seniorId: 'u-sen-3',
      seniorName: 'M. Sharma',
      service: 'tech_help',
      status: 'in_progress',
      durationMinutes: 45,
      approximateArea: 'Tonk Road, Jaipur',
      destinationLat: 26.87,
      destinationLng: 75.8,
      checkInAt: new Date(now - 35 * 60 * 1000).toISOString(),
      notes: 'Helping with digital banking app setup',
      sos: false,
      locationSharingEnabled: true,
    };
    this.ensureVisit(seedLost);
    this.locations.set('vis-live-lost', {
      visitId: 'vis-live-lost',
      volunteerId: 'u-vol-nisha',
      lat: 26.868,
      lng: 75.795,
      updatedAt: new Date(now - 195 * 1000).toISOString(), // 195s ago (> 120s threshold)
      source: 'simulated',
    });

    // 4. Delhi: Pooja M. (on_the_way, unit-delhi-1)
    const seedDelhi: Visit = {
      id: 'vis-live-delhi',
      requestId: 'req-live-4',
      volunteerId: 'u-vol-delhi-1',
      seniorId: 'u-sen-4',
      seniorName: 'S. Gupta',
      service: 'errands',
      status: 'on_the_way',
      durationMinutes: 60,
      approximateArea: 'Hauz Khas, New Delhi',
      destinationLat: 28.5494,
      destinationLng: 77.2001,
      startedRouteAt: new Date(now - 8 * 60 * 1000).toISOString(),
      notes: 'Pharmacy pickup',
      sos: false,
      locationSharingEnabled: true,
    };
    this.ensureVisit(seedDelhi);
    this.locations.set('vis-live-delhi', {
      visitId: 'vis-live-delhi',
      volunteerId: 'u-vol-delhi-1',
      lat: 28.54,
      lng: 77.195,
      updatedAt: new Date(now - 25 * 1000).toISOString(), // 25s ago
      source: 'simulated',
    });
  }

  private static ensureVisit(visit: Visit): void {
    const existing = dataStore.getVisitById(visit.id);
    if (!existing) {
      dataStore.createVisit(visit);
    } else {
      dataStore.updateVisit(visit.id, visit);
    }
  }

  /**
   * Resets demo state: clears in-memory locations, rate timers, and logs,
   * then re-populates seed visits.
   */
  public static resetDemo(): void {
    this.locations.clear();
    this.lastUpdateTimestamps.clear();
    this.accessLogs = [];
    this.initSeeds();
  }
}

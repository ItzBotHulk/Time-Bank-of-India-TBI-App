import { dataStore } from '../data/store';
import { HelpRequest, ServiceType, Visit } from '../models/types';
import { config } from '../config';

export class RequestService {
  public static getAll(filters?: {
    status?: string;
    seniorId?: string;
    volunteerId?: string;
    currentUserRole?: string;
  }) {
    const excludeAwaiting = filters?.currentUserRole === 'volunteer';
    return dataStore.getRequests({
      ...filters,
      excludeAwaitingVerification: excludeAwaiting,
    });
  }

  public static getById(id: string) {
    const req = dataStore.getRequestById(id);
    if (!req) {
      throw new Error(`Help request ${id} not found.`);
    }
    return req;
  }

  public static create(params: {
    seniorId: string;
    requestedBy: string;
    service: ServiceType;
    date: string;
    time: string;
    notes?: string;
    location?: string;
  }): HelpRequest {
    const senior = dataStore.getUserById(params.seniorId);

    let status: HelpRequest['status'] = 'pending';
    let awaitingVerification = false;

    // Gating rule: unverified seniors can post requests, but marked awaiting verification & hidden from volunteers
    if (config.seniorVerificationGating) {
      const ver = dataStore.getVerificationByUserId(params.seniorId);
      if (!ver || ver.status !== 'verified') {
        status = 'awaiting_verification';
        awaitingVerification = true;
      }
    }

    const newRequest: HelpRequest = {
      id: `req-${Date.now()}`,
      seniorId: params.seniorId,
      seniorName: senior?.name || 'Asha Devi',
      requestedBy: params.requestedBy,
      service: params.service,
      date: params.date,
      time: params.time,
      notes: params.notes || '',
      location: params.location || 'Jaipur, Rajasthan',
      distanceKm: Math.round((1.0 + Math.random() * 4.0) * 10) / 10,
      status,
      awaitingVerification,
      createdAt: new Date().toISOString(),
    };

    return dataStore.createRequest(newRequest);
  }

  public static accept(requestId: string, volunteerId: string): { request: HelpRequest; visit: Visit } {
    // Gating rule: volunteer cannot accept request unless verified (error code VERIFICATION_REQUIRED)
    if (config.volunteerVerificationGating) {
      const ver = dataStore.getVerificationByUserId(volunteerId);
      if (!ver || ver.status !== 'verified') {
        const err: any = new Error('Volunteer verification is required to accept requests.');
        err.code = 'VERIFICATION_REQUIRED';
        err.statusCode = 403;
        throw err;
      }
    }

    const req = dataStore.getRequestById(requestId);
    if (!req) {
      throw new Error(`Help request ${requestId} not found.`);
    }

    if (req.status !== 'pending') {
      throw new Error(`Request cannot be accepted because status is ${req.status}.`);
    }

    const volunteer = dataStore.getUserById(volunteerId);
    const volunteerName = volunteer ? volunteer.name : 'Volunteer';

    // 1. Update Request
    const updatedReq = dataStore.updateRequest(requestId, {
      status: 'matched',
      volunteerId,
      volunteerName,
    });

    if (!updatedReq) {
      throw new Error('Failed to update request.');
    }

    // 2. Create Visit record with 4-digit check-in code (e.g. 4817)
    const randomCode = Math.floor(1000 + Math.random() * 9000).toString();
    const newVisit: Visit = {
      id: `vis-${Date.now()}`,
      requestId,
      volunteerId,
      seniorId: req.seniorId,
      seniorName: req.seniorName,
      service: req.service,
      status: 'accepted',
      durationMinutes: 60,
      checkInCode: randomCode,
    };

    dataStore.createVisit(newVisit);

    // 3. Notify senior
    dataStore.addNotification({
      id: `notif-${Date.now()}`,
      userId: req.seniorId,
      title: 'Volunteer Found!',
      body: `${volunteerName} has accepted your request for ${req.service}. Your check-in code is ${randomCode}.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    return { request: updatedReq, visit: newVisit };
  }

  public static cancel(requestId: string): HelpRequest {
    const req = dataStore.getRequestById(requestId);
    if (!req) {
      throw new Error(`Help request ${requestId} not found.`);
    }

    const updated = dataStore.updateRequest(requestId, {
      status: 'cancelled',
    });

    if (!updated) {
      throw new Error('Failed to cancel request.');
    }

    return updated;
  }
}

import { Request, Response, NextFunction } from 'express';
import { dataStore } from '../data/store';
import { User } from '../models/types';

export class AdminController {
  public static async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const unitId = (req.query.unitId as string) || req.user?.unitId || 'unit-jaipur-1';
      const summary = dataStore.getAdminSummary(unitId);
      res.json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  }

  public static async getMembers(req: Request, res: Response, next: NextFunction) {
    try {
      const rawMembers = dataStore.getUsers();
      // Privacy by design: Admin sees only the count, never the contact details
      const members = rawMembers.map((m) => {
        const circleCount = (m.emergencyContacts || []).length;
        const { emergencyContacts, pinHash, pinSalt, ...safeMember } = m as any;
        return {
          ...safeMember,
          trustedCircleCount: circleCount,
        };
      });
      res.json({ success: true, data: members });
    } catch (err) {
      next(err);
    }
  }

  public static async addMember(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, phone, role, unit, city, language } = req.body;
      if (!name || !phone || !role) {
        return res.status(400).json({
          success: false,
          error: { message: 'Name, phone, and role are required', statusCode: 400 },
        });
      }
      const cleanPhone = phone.replace(/\D/g, '');
      if (cleanPhone.length < 10) {
        return res.status(400).json({
          success: false,
          error: { message: 'Phone must be a valid 10-digit number', statusCode: 400 },
        });
      }
      const newMember: User = {
        id: `u-${role.slice(0, 3)}-${Date.now()}`,
        name: name.trim(),
        phone: phone.startsWith('+91') ? phone : `+91 ${cleanPhone.slice(-10)}`,
        role,
        unitId: unit || 'unit-jaipur-1',
        language: language === 'hi' ? 'hi' : 'en',
        status: 'active',
        emergencyContacts: [],
      };
      dataStore.addUser(newMember);
      res.status(201).json({ success: true, data: newMember });
    } catch (err) {
      next(err);
    }
  }

  public static async importMembers(req: Request, res: Response, next: NextFunction) {
    try {
      const { members } = req.body;
      if (!Array.isArray(members)) {
        return res.status(400).json({
          success: false,
          error: { message: 'members must be an array', statusCode: 400 },
        });
      }
      const created: User[] = [];
      for (const m of members) {
        const cleanPhone = (m.phone || '').replace(/\D/g, '');
        const newMember: User = {
          id: `u-${(m.role || 'vol').slice(0, 3)}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: m.name ? m.name.trim() : 'Member',
          phone: m.phone?.startsWith('+91') ? m.phone : `+91 ${cleanPhone.slice(-10)}`,
          role: m.role || 'volunteer',
          unitId: m.unit || 'unit-jaipur-1',
          language: m.language === 'hi' ? 'hi' : 'en',
          status: 'active',
          emergencyContacts: [],
        };
        dataStore.addUser(newMember);
        created.push(newMember);
      }
      res.status(201).json({ success: true, data: created, count: created.length });
    } catch (err) {
      next(err);
    }
  }

  public static async updateMemberStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!['pending', 'active', 'suspended'].includes(status)) {
        return res.status(400).json({
          success: false,
          error: { message: 'Invalid status. Must be pending, active, or suspended.', statusCode: 400 },
        });
      }

      const updated = dataStore.updateUserStatus(id, status);
      if (!updated) {
        return res.status(404).json({
          success: false,
          error: { message: `Member ${id} not found.`, statusCode: 404 },
        });
      }

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  public static async getReports(req: Request, res: Response, next: NextFunction) {
    try {
      const visits = dataStore.getVisits();
      const requests = dataStore.getRequests();
      const credits = dataStore.getCreditEntries();

      res.json({
        success: true,
        data: {
          generatedAt: new Date().toISOString(),
          totalRequests: requests.length,
          totalVisits: visits.length,
          totalCreditsTransacted: credits.length,
          requests,
          visits,
          credits,
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

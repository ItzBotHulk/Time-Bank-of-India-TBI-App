import request from 'supertest';
import { app } from '../src/index';
import { dataStore } from '../src/data/store';
import { ImpactService } from '../src/services/impactService';
import { BadgeService, BADGE_DEFINITIONS } from '../src/services/badgeService';
import { CertificateService, CERTIFICATE_MINIMUM_HOURS } from '../src/services/certificateService';
import { ThankYouNoteService } from '../src/services/thankYouNoteService';
import { AdminImpactService } from '../src/services/adminImpactService';

describe('Stage 13: Impact, Badges, Certificate & Thank-You Notes Tests', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  describe('1. Impact Stats Service (GET /me/impact)', () => {
    it('computes accurate impact stats derived strictly from completed visits and ledger', async () => {
      const stats = ImpactService.getUserImpactStats('u-vol-1');

      expect(stats.userId).toBe('u-vol-1');
      expect(stats.totalHours).toBe(18);
      expect(stats.totalMinutes).toBe(1080); // 120 + 180 + 180 + 240 + 180 + 180 = 1080 mins (18 hrs)
      expect(stats.visitCount).toBe(6);
      expect(stats.distinctSeniorsHelped).toBe(4);
      expect(stats.monthsActive).toBe(3); // Aug, Sep, Oct 2026
      expect(stats.firstVisitDate).toBe('2026-08-15T15:00:00.000Z');
      expect(stats.lastVisitDate).toBe('2026-10-12T16:00:00.000Z');
    });

    it('returns empty/zero stats for a new volunteer with no completed visits', async () => {
      const stats = ImpactService.getUserImpactStats('u-vol-new');

      expect(stats.totalHours).toBe(0);
      expect(stats.totalMinutes).toBe(0);
      expect(stats.visitCount).toBe(0);
      expect(stats.distinctSeniorsHelped).toBe(0);
      expect(stats.monthsActive).toBe(0);
      expect(stats.firstVisitDate).toBeNull();
      expect(stats.lastVisitDate).toBeNull();
    });

    it('API endpoint GET /me/impact returns stats payload with authentication', async () => {
      const res = await request(app)
        .get('/me/impact')
        .set('x-user-id', 'u-vol-1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.stats.totalHours).toBe(18);
      expect(res.body.stats.distinctSeniorsHelped).toBe(4);
    });
  });

  describe('2. Badge Service & Milestone Rules (GET /me/badges)', () => {
    it('accurately evaluates earned badges and calculates next milestone with progress', () => {
      const { earned, next } = BadgeService.getUserBadges('u-vol-1');

      // Riya has 18 hours: earned first_visit (1) and bronze_10h (10)
      expect(earned.length).toBe(2);
      expect(earned[0].id).toBe('badge-first-visit');
      expect(earned[1].id).toBe('badge-bronze-10h');
      expect(earned[0].tbiNotice).toBe('TBI to confirm');
      expect(earned[1].tbiNotice).toBe('TBI to confirm');

      // Next badge is silver_25h (25 - 18 = 7 hours remaining)
      expect(next).not.toBeNull();
      expect(next?.id).toBe('badge-silver-25h');
      expect(next?.hoursRemaining).toBe(7);
      expect(next?.progressPercent).toBe(53); // (18 - 10) / (25 - 10) = 8 / 15 ≈ 53%
      expect(next?.tbiNotice).toBe('TBI to confirm');
    });

    it('returns first milestone as next badge for a new volunteer with 0 visits', () => {
      const { earned, next } = BadgeService.getUserBadges('u-vol-new');

      expect(earned.length).toBe(0);
      expect(next).not.toBeNull();
      expect(next?.id).toBe('badge-first-visit');
      expect(next?.progressPercent).toBe(0);
    });

    it('strictly forbids ranking or comparative fields in badge responses', async () => {
      const res = await request(app)
        .get('/me/badges')
        .set('x-user-id', 'u-vol-1');

      expect(res.status).toBe(200);
      expect(res.body.leaderboard).toBeUndefined();
      expect(res.body.rank).toBeUndefined();
      expect(res.body.percentile).toBeUndefined();
    });
  });

  describe('3. Volunteer Certificate Service (GET /me/certificate)', () => {
    it('generates eligible certificate for volunteer with >= 10 hours', async () => {
      const cert = CertificateService.getCertificateData('u-vol-1');

      expect(cert.isEligible).toBe(true);
      expect(cert.hours).toBe(18);
      expect(cert.isSample).toBe(true);
      expect(cert.sample).toBe(true);
      expect(cert.thresholdNotice).toBe('TBI to confirm');
      expect(cert.signatoryPlaceholder).toBe('[Authorised signatory: to be added by TBI]');
      expect(cert.disclaimer).toContain('Sample certificate');
      expect(cert.period).toContain('2026');
    });

    it('marks certificate as not eligible for new volunteer with < 10 hours', async () => {
      const cert = CertificateService.getCertificateData('u-vol-new');

      expect(cert.isEligible).toBe(false);
      expect(cert.hours).toBe(0);
      expect(cert.minimumHoursRequired).toBe(CERTIFICATE_MINIMUM_HOURS);
      expect(cert.thresholdNotice).toBe('TBI to confirm');
    });

    it('API endpoint GET /me/certificate returns certificate metadata', async () => {
      const res = await request(app)
        .get('/me/certificate')
        .set('x-user-id', 'u-vol-1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.certificate.isEligible).toBe(true);
      expect(res.body.certificate.signatoryPlaceholder).toBe('[Authorised signatory: to be added by TBI]');
    });
  });

  describe('4. Thank-You Notes Flow & Restrictions', () => {
    it('allows a senior to send a thank-you note for their completed visit', () => {
      // vis-3 is with senior u-sen-2
      const note = ThankYouNoteService.addThankYouNote({
        visitId: 'vis-3',
        senderUserId: 'u-sen-2',
        text: 'Thank you for accompanying me safely to the eye clinic. Very comforting!',
        presetKey: 'medical_comfort',
      });

      expect(note.id).toBeDefined();
      expect(note.visitId).toBe('vis-3');
      expect(note.fromSeniorId).toBe('u-sen-2');
      expect(note.toVolunteerId).toBe('u-vol-1');
      expect(note.text).toContain('eye clinic');
      expect(note.hiddenByVolunteer).toBe(false);
    });

    it('blocks a non-participant from sending a thank-you note (403)', () => {
      expect(() => {
        ThankYouNoteService.addThankYouNote({
          visitId: 'vis-3',
          senderUserId: 'u-vol-2', // unrelated volunteer
          text: 'Trying to forge a note.',
        });
      }).toThrow(/Only the senior or authorized family member/);
    });

    it('enforces 1 thank-you note per visit rule', () => {
      // vis-2 already has ty-1 in seed data
      expect(() => {
        ThankYouNoteService.addThankYouNote({
          visitId: 'vis-2',
          senderUserId: 'u-sen-1',
          text: 'Trying to add a second note.',
        });
      }).toThrow(/already been submitted/);
    });

    it('enforces maximum 200 characters limit on notes', () => {
      const longText = 'A'.repeat(201);
      expect(() => {
        ThankYouNoteService.addThankYouNote({
          visitId: 'vis-3',
          senderUserId: 'u-sen-2',
          text: longText,
        });
      }).toThrow(/cannot exceed 200 characters/);
    });

    it('allows a volunteer to hide a note from their profile', () => {
      const updated = ThankYouNoteService.hideThankYouNote('ty-1', 'u-vol-1', true);
      expect(updated.hiddenByVolunteer).toBe(true);

      // Default getter excludes hidden notes
      const visible = ThankYouNoteService.getVolunteerThankYouNotes('u-vol-1', false);
      expect(visible.find((n) => n.id === 'ty-1')).toBeUndefined();

      // Getter with includeHidden returns it
      const all = ThankYouNoteService.getVolunteerThankYouNotes('u-vol-1', true);
      expect(all.find((n) => n.id === 'ty-1')).toBeDefined();
    });
  });

  describe('5. Admin Impact Report & Small-Count Suppression (GET /admin/impact)', () => {
    it('masks any count between 1 and 4 as "<5" for privacy protection', () => {
      const report = AdminImpactService.getAdminImpactReport({
        adminUnitId: 'unit-jaipur-1',
        isTrustAdmin: true,
      });

      expect(report.privacyNotice).toContain('<5');

      // Check visitsByService: small counts are suppressed as '<5'
      Object.values(report.visitsByService).forEach((val) => {
        if (typeof val === 'number') {
          expect(val === 0 || val >= 5).toBe(true);
        } else {
          expect(val).toBe('<5');
        }
      });
    });

    it('unit admin cannot access impact report for a different unit (403)', async () => {
      const res = await request(app)
        .get('/admin/impact?unit=unit-delhi-1')
        .set('x-mock-user-id', 'u-adm-1') // Jaipur unit admin
        .set('x-mock-role', 'unit_admin')
        .set('x-mock-unit-id', 'unit-jaipur-1');

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('assigned unit');
    });

    it('trust admin can access impact report across units', async () => {
      const res = await request(app)
        .get('/admin/impact?unit=unit-delhi-1')
        .set('x-mock-user-id', 'u-adm-trust')
        .set('x-mock-role', 'trust_admin');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.report).toBeDefined();
    });
  });
});

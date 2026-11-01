import { ImpactService } from './impactService';
import { EarnedBadge, NextBadge, BadgeDefinition } from '../models/types';

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'badge-first-visit',
    name: 'First Steps',
    nameHi: 'पहली मदद',
    description: 'Completed your very first volunteer visit with care and dedication.',
    thresholdHours: 0,
    thresholdVisits: 1,
    tier: 'bronze',
    tbiNotice: 'TBI to confirm',
  },
  {
    id: 'badge-bronze-10h',
    name: 'Bronze Helper',
    nameHi: 'कांस्य सहायक',
    description: 'Contributed 10+ hours of companionship and active community care.',
    thresholdHours: 10,
    tier: 'bronze',
    tbiNotice: 'TBI to confirm',
  },
  {
    id: 'badge-silver-25h',
    name: 'Silver Champion',
    nameHi: 'रजत चैंपियन',
    description: 'Dedicated 25+ hours of heartfelt community support for elders.',
    thresholdHours: 25,
    tier: 'silver',
    tbiNotice: 'TBI to confirm',
  },
  {
    id: 'badge-gold-50h',
    name: 'Gold Guardian',
    nameHi: 'स्वर्ण संरक्षक',
    description: 'Achieved 50+ hours of sustained, transformative elder care.',
    thresholdHours: 50,
    tier: 'gold',
    tbiNotice: 'TBI to confirm',
  },
];

export class BadgeService {
  /**
   * Retrieves all earned badges and the next badge for a volunteer.
   * Individual milestone recognition only — strictly NO leaderboards or ranking.
   */
  public static getUserBadges(userId: string): { earned: EarnedBadge[]; next: NextBadge | null } {
    const stats = ImpactService.getUserImpactStats(userId);
    const earned: EarnedBadge[] = [];

    // Milestone 1: First Visit
    if (stats.visitCount >= 1) {
      const def = BADGE_DEFINITIONS[0];
      earned.push({
        id: def.id,
        name: def.name,
        nameHi: def.nameHi,
        description: def.description,
        tier: def.tier,
        thresholdHours: def.thresholdHours,
        earnedAt: stats.firstVisitDate || new Date().toISOString(),
        tbiNotice: def.tbiNotice,
      });
    }

    // Milestones by Hours: 10h, 25h, 50h
    for (let i = 1; i < BADGE_DEFINITIONS.length; i++) {
      const def = BADGE_DEFINITIONS[i];
      if (stats.totalHours >= def.thresholdHours) {
        earned.push({
          id: def.id,
          name: def.name,
          nameHi: def.nameHi,
          description: def.description,
          tier: def.tier,
          thresholdHours: def.thresholdHours,
          earnedAt: stats.lastVisitDate || new Date().toISOString(),
          tbiNotice: def.tbiNotice,
        });
      }
    }

    // Next badge determination
    let next: NextBadge | null = null;
    if (stats.visitCount === 0) {
      const def = BADGE_DEFINITIONS[0];
      next = {
        id: def.id,
        name: def.name,
        nameHi: def.nameHi,
        description: def.description,
        tier: def.tier,
        thresholdHours: 1,
        hoursRemaining: 1,
        progressPercent: 0,
        tbiNotice: def.tbiNotice,
      };
    } else {
      // Find the first hour-based badge not yet earned
      const nextDef = BADGE_DEFINITIONS.slice(1).find((b) => stats.totalHours < b.thresholdHours);
      if (nextDef) {
        const prevThreshold = nextDef.thresholdHours === 10 ? 0 : nextDef.thresholdHours === 25 ? 10 : 25;
        const progressSpan = nextDef.thresholdHours - prevThreshold;
        const currentProgress = Math.max(0, stats.totalHours - prevThreshold);
        const progressPercent = Math.min(100, Math.round((currentProgress / progressSpan) * 100));
        const hoursRemaining = Math.max(0, nextDef.thresholdHours - stats.totalHours);

        next = {
          id: nextDef.id,
          name: nextDef.name,
          nameHi: nextDef.nameHi,
          description: nextDef.description,
          tier: nextDef.tier,
          thresholdHours: nextDef.thresholdHours,
          hoursRemaining,
          progressPercent,
          tbiNotice: nextDef.tbiNotice,
        };
      }
    }

    return { earned, next };
  }
}


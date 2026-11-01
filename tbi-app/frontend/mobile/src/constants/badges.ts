import { BadgeDefinition } from '../types';

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'badge-first-visit',
    name: 'First Steps',
    nameHi: 'पहली मदद',
    description: 'Completed your very first volunteer visit with care and dedication.',
    descriptionHi: 'देखभाल और समर्पण के साथ अपनी पहली स्वयंसेवी यात्रा पूरी की।',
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
    descriptionHi: 'साथ और सक्रिय सामुदायिक देखभाल के लिए 10+ घंटे समर्पित किए।',
    thresholdHours: 10,
    tier: 'bronze',
    tbiNotice: 'TBI to confirm',
  },
  {
    id: 'badge-silver-25h',
    name: 'Silver Champion',
    nameHi: 'रजत चैंपियन',
    description: 'Dedicated 25+ hours of heartfelt community support for elders.',
    descriptionHi: 'बुजुर्गों के लिए 25+ घंटे की हार्दिक सामुदायिक सहायता समर्पित की।',
    thresholdHours: 25,
    tier: 'silver',
    tbiNotice: 'TBI to confirm',
  },
  {
    id: 'badge-gold-50h',
    name: 'Gold Guardian',
    nameHi: 'स्वर्ण संरक्षक',
    description: 'Achieved 50+ hours of sustained, transformative elder care.',
    descriptionHi: 'बुजुर्गों की देखभाल में 50+ घंटे का निरंतर और परिवर्तनकारी योगदान।',
    thresholdHours: 50,
    tier: 'gold',
    tbiNotice: 'TBI to confirm',
  },
];


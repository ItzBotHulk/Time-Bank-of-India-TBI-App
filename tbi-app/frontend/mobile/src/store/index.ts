import { create } from 'zustand';
import { User, UserRole, UserLanguage } from '../types';

interface AppState {
  currentUser: User | null;
  currentRole: UserRole;
  language: UserLanguage;
  textScale: number; // 1.0 (default), 1.25 (large), 1.5 (extra large)
  isMockMode: boolean;
  seniorConsentShareVisitsWithFamily: boolean;
  setCurrentUser: (user: User | null) => void;
  setCurrentRole: (role: UserRole) => void;
  setLanguage: (lang: UserLanguage) => void;
  setTextScale: (scale: number) => void;
  setIsMockMode: (mock: boolean) => void;
  setSeniorConsentShareVisitsWithFamily: (consent: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: {
    id: 'u-vol-1',
    name: 'Riya Sharma',
    phone: '+91 98765 43210',
    role: 'volunteer',
    language: 'en',
    unitId: 'unit-jaipur-1',
    status: 'active',
    emergencyContacts: [
      { name: 'Sanjay Sharma', phone: '+91 98765 00001', relation: 'Father' },
    ],
  },
  currentRole: 'volunteer',
  language: 'en',
  textScale: 1.0,
  isMockMode: false,
  seniorConsentShareVisitsWithFamily: true,
  setCurrentUser: (currentUser) => set({ currentUser }),
  setCurrentRole: (currentRole) => set({ currentRole }),
  setLanguage: (language) => set({ language }),
  setTextScale: (textScale) => set({ textScale }),
  setIsMockMode: (isMockMode) => set({ isMockMode }),
  setSeniorConsentShareVisitsWithFamily: (seniorConsentShareVisitsWithFamily) =>
    set({ seniorConsentShareVisitsWithFamily }),
}));

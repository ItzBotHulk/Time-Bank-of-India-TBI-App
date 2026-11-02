import { Visit } from '../types';

export interface VisitDisplayState {
  statusLabel: string;
  isTimerRunning: boolean;
  startTimestamp?: string;
  timingSubtitle: string;
  codeTitle: string;
  serviceTitle: string;
}

export function getVisitDisplayState(
  visit: Visit | null | undefined,
  language: 'en' | 'hi' = 'en',
  isSenior = false
): VisitDisplayState {
  const isHi = language === 'hi';
  const status = visit?.status || 'in_progress';

  // 1. Status label derived strictly from state machine
  let statusLabel = isHi ? 'सेवा प्रगति पर है' : 'Visit in progress';
  let isTimerRunning = false;
  let timingSubtitle = '';

  if (status === 'on_the_way') {
    statusLabel = isHi ? 'स्वयंसेवक रास्ते में है' : 'On the way';
    timingSubtitle = isHi ? 'वरिष्ठ नागरिक के पते की ओर' : 'En route to senior destination';
  } else if (status === 'arrived') {
    statusLabel = isHi ? 'दरवाज़े पर पहुँच चुके हैं' : 'Volunteer arrived';
    timingSubtitle = isHi ? 'चेक-इन सत्यापन लंबित' : 'Awaiting OTP check-in';
  } else if (status === 'in_progress') {
    statusLabel = isHi ? 'सेवा प्रगति पर है' : 'Visit in progress';
    isTimerRunning = true;
    if (visit?.checkInAt) {
      const checkInDate = new Date(visit.checkInAt);
      const timeStr = !isNaN(checkInDate.getTime())
        ? checkInDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '4:02 PM';
      timingSubtitle = isHi ? `शाम ${timeStr} पर चेक-इन किया गया` : `Checked in at ${timeStr}`;
    } else {
      timingSubtitle = isHi ? 'शाम 4:02 बजे चेक-इन किया गया' : 'Checked in at 4:02 PM';
    }
  } else if (status === 'completed') {
    statusLabel = isHi ? 'सेवा पूर्ण' : 'Visit completed';
    timingSubtitle = isHi ? 'सफलतापूर्वक चेक-आउट किया गया' : 'Checked out successfully';
  } else if (status === 'cancelled') {
    statusLabel = isHi ? 'विज़िट रद्द' : 'Visit cancelled';
    timingSubtitle = isHi ? 'अनुरोध बोर्ड पर वापस' : 'Returned to board';
  } else {
    statusLabel = isHi ? 'विज़िट स्वीकृत' : 'Visit scheduled';
    timingSubtitle = isHi ? 'शेड्यूल समय: 4:00 PM' : 'Scheduled for 4:00 PM';
  }

  // 2. Canonical service title
  const service = visit?.service || 'company';
  let serviceName = 'Company';
  if (service === 'hospital_visit') serviceName = isHi ? 'अस्पताल यात्रा' : 'Hospital visit';
  else if (service === 'tech_help') serviceName = isHi ? 'तकनीकी सहायता' : 'Tech help';
  else if (service === 'errands') serviceName = isHi ? 'दैनिक काम' : 'Errands';
  else serviceName = isHi ? 'साथ बिताना' : 'Company';

  const seniorName = visit?.seniorName || 'Asha Devi';
  const serviceTitle = isHi
    ? `${seniorName} के साथ ${serviceName}`
    : `${serviceName} with ${seniorName}`;

  // 3. Senior sees "Your visit code", Volunteer sees "Check-in code from senior"
  const codeTitle = isSenior
    ? (isHi ? 'आपका विज़िट कोड' : 'Your visit code')
    : (isHi ? 'वरिष्ठ नागरिक से चेक-इन कोड' : 'Check-in code from senior');

  // Start timestamp for timer (only when in_progress)
  const startTimestamp = isTimerRunning
    ? visit?.checkInAt || new Date(Date.now() - 24 * 60 * 1000).toISOString()
    : undefined;

  return {
    statusLabel,
    isTimerRunning,
    startTimestamp,
    timingSubtitle,
    codeTitle,
    serviceTitle,
  };
}

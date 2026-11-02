/**
 * Shared mobile utilities
 */

export const formatHoursDisplay = (hours: number, lang: 'en' | 'hi' = 'en'): string => {
  const suffix = lang === 'hi' ? 'घंटे' : 'hrs';
  return `${hours} ${suffix}`;
};

export const formatDistanceDisplay = (km: number, lang: 'en' | 'hi' = 'en'): string => {
  const suffix = lang === 'hi' ? 'किमी दूर' : 'km away';
  return `${km} ${suffix}`;
};

export const formatDateTimeDisplay = (
  dateStr: string,
  timeStr?: string,
  lang: 'en' | 'hi' = 'en'
): string => {
  if (!dateStr) return '';

  // If timeStr is not provided, check if dateStr contains both date and time (e.g. "Tomorrow, 10 AM")
  let effectiveDate = dateStr;
  let effectiveTime = timeStr;

  if (!effectiveTime && dateStr.includes(',')) {
    const parts = dateStr.split(',');
    effectiveDate = parts[0]?.trim() || '';
    effectiveTime = parts.slice(1).join(',').trim();
  }

  if (lang !== 'hi') {
    return effectiveTime ? `${effectiveDate}, ${effectiveTime}` : effectiveDate;
  }

  // Hindi date mappings
  let hindiDate = effectiveDate;
  if (/tomorrow/i.test(effectiveDate)) {
    hindiDate = 'कल';
  } else if (/today/i.test(effectiveDate)) {
    hindiDate = 'आज';
  } else if (/sat(urday)?/i.test(effectiveDate)) {
    hindiDate = 'शनि';
  } else if (/sun(day)?/i.test(effectiveDate)) {
    hindiDate = 'रवि';
  } else if (/mon(day)?/i.test(effectiveDate)) {
    hindiDate = 'सोम';
  } else if (/tue(sday)?/i.test(effectiveDate)) {
    hindiDate = 'मंगल';
  } else if (/wed(nesday)?/i.test(effectiveDate)) {
    hindiDate = 'बुध';
  } else if (/thu(rsday)?/i.test(effectiveDate)) {
    hindiDate = 'गुरु';
  } else if (/fri(day)?/i.test(effectiveDate)) {
    hindiDate = 'शुक्र';
  }

  if (!effectiveTime) {
    return hindiDate;
  }

  // Hindi time formatting
  let hindiTime = effectiveTime;
  if (/10(:00)?\s*AM/i.test(effectiveTime)) {
    hindiTime = 'सुबह 10:00 बजे';
  } else if (/11(:00)?\s*AM/i.test(effectiveTime)) {
    hindiTime = 'सुबह 11:00 बजे';
  } else if (/4(:00)?\s*PM/i.test(effectiveTime)) {
    hindiTime = 'शाम 4:00 बजे';
  } else if (/5(:00)?\s*PM/i.test(effectiveTime)) {
    hindiTime = 'शाम 5:00 बजे';
  } else if (/2(:00)?\s*PM/i.test(effectiveTime)) {
    hindiTime = 'दोपहर 2:00 बजे';
  } else if (/3(:00)?\s*PM/i.test(effectiveTime)) {
    hindiTime = 'दोपहर 3:00 बजे';
  } else if (/AM/i.test(effectiveTime)) {
    const rawDigits = effectiveTime.replace(/AM/i, '').trim();
    hindiTime = `सुबह ${rawDigits} बजे`;
  } else if (/PM/i.test(effectiveTime)) {
    const rawDigits = effectiveTime.replace(/PM/i, '').trim();
    hindiTime = `शाम ${rawDigits} बजे`;
  }

  return `${hindiDate}, ${hindiTime}`;
};

export const formatNameDisplay = (name?: string, lang: 'en' | 'hi' = 'en'): string => {
  if (!name) return '';
  if (lang !== 'hi') return name;

  const nameMap: Record<string, string> = {
    'Asha Devi': 'आशा देवी',
    'R. Kumar': 'आर. कुमार',
    'Rajesh Kumar': 'राजेश कुमार',
    'M. Sharma': 'एम. शर्मा',
    'Manju Sharma': 'मंजू शर्मा',
    'S. Gupta': 'एस. गुप्ता',
    'Suresh Gupta': 'सुरेश गुप्ता',
    'Riya Sharma': 'रिया शर्मा',
    'Riya': 'रिया',
    'Vikram Devi': 'विक्रम देवी',
    'Vikram Sharma': 'विक्रम शर्मा',
    'Vikram': 'विक्रम',
    'Amit Patel': 'अमित पटेल',
    'Sunil Verma': 'सुनील वर्मा',
    'Senior Citizen': 'वरिष्ठ नागरिक',
    'Senior': 'वरिष्ठ नागरिक',
    'Volunteer': 'स्वयंसेवक',
    'Verified Volunteer': 'सत्यापित स्वयंसेवक',
    'Active Volunteer': 'सक्रिय स्वयंसेवक',
    'Family Member': 'परिवार सदस्य',
    'Mr. Sharma': 'श्री शर्मा',
  };

  if (nameMap[name]) return nameMap[name];

  let translated = name;
  for (const [en, hi] of Object.entries(nameMap)) {
    translated = translated.replace(new RegExp(en, 'gi'), hi);
  }
  return translated;
};

export const formatLocationDisplay = (loc?: string, lang: 'en' | 'hi' = 'en'): string => {
  if (!loc) return '';
  if (lang !== 'hi') return loc;

  const locMap: Record<string, string> = {
    'Bapu Nagar, Jaipur': 'बापू नगर, जयपुर',
    'Bapu Nagar': 'बापू नगर',
    'SMS Hospital, Jaipur': 'एसएमएस अस्पताल, जयपुर',
    'SMS Hospital': 'एसएमएस अस्पताल',
    'Malviya Nagar, Jaipur': 'मालवीय नगर, जयपुर',
    'Malviya Nagar': 'मालवीय नगर',
    'Vaishali Nagar, Jaipur': 'वैशाली नगर, जयपुर',
    'Vaishali Nagar': 'वैशाली नगर',
    'C-Scheme, Jaipur': 'सी-स्कीम, जयपुर',
    'C-Scheme': 'सी-स्कीम',
    'Raja Park, Jaipur': 'राजा पार्क, जयपुर',
    'Raja Park': 'राजा पार्क',
    'Mansarovar, Jaipur': 'मानसरोवर, जयपुर',
    'Mansarovar': 'मानसरोवर',
    'Jaipur Unit': 'जयपुर यूनिट',
    'Jaipur': 'जयपुर',
  };

  if (locMap[loc]) return locMap[loc];

  let translated = loc;
  for (const [en, hi] of Object.entries(locMap)) {
    translated = translated.replace(new RegExp(en, 'gi'), hi);
  }
  return translated;
};

export const formatDescriptionDisplay = (desc?: string, lang: 'en' | 'hi' = 'en'): string => {
  if (!desc) return '';
  let text = desc;

  if (lang === 'en') {
    text = text.replace(/Company visit/gi, 'Company');
    text = text.replace(/Request Call|Phone help/gi, 'Tech help');
    return text;
  }

  // Replace services in Hindi
  text = text.replace(/Company visit|Company/gi, 'साथ बिताना');
  text = text.replace(/Hospital visit/gi, 'अस्पताल यात्रा');
  text = text.replace(/Request Call|Phone help|Tech help/gi, 'तकनीकी सहायता');
  text = text.replace(/Errands/gi, 'दैनिक काम');
  text = text.replace(/Help for my mother/gi, 'मेरी माँ के लिए सहायता');
  text = text.replace(/Prior monthly balance carryforward/gi, 'पिछले महीने का शेष आगे लाया गया');
  text = text.replace(/Gifted credits to Senior/gi, 'वरिष्ठ नागरिक को उपहार स्वरूप क्रेडिट');
  text = text.replace(/Volunteer Rescheduled/gi, 'स्वयंसेवक ने विज़िट पुनर्निर्धारित की');
  text = text.replace(/Volunteer could not make it\. Your request is back on the community board\./gi, 'स्वयंसेवक उपस्थित नहीं हो सके। आपका अनुरोध कम्युनिटी बोर्ड पर वापस उपलब्ध है।');
  text = text.replace(/Volunteer unable to attend/gi, 'स्वयंसेवक उपस्थित होने में असमर्थ');

  // Replace names
  text = formatNameDisplay(text, 'hi');

  // Replace locations
  text = formatLocationDisplay(text, 'hi');

  // Replace months
  text = text.replace(/\bOct\b/gi, 'अक्टूबर');
  text = text.replace(/\bNov\b/gi, 'नवंबर');
  text = text.replace(/\bDec\b/gi, 'दिसंबर');
  text = text.replace(/\bJan\b/gi, 'जनवरी');

  return text;
};

/**
 * Format approximate area and distance before request acceptance (privacy preservation).
 * Example: "2.4 km, Malviya Nagar" or "2.4 किमी, मालवीय नगर".
 * Exact house/street address is strictly hidden until accepted.
 */
export const formatApproximateAreaDisplay = (
  loc?: string,
  distanceKm?: number,
  lang: 'en' | 'hi' = 'en',
  approxArea?: string
): string => {
  const dist = distanceKm !== undefined ? distanceKm : 2.0;
  const distStr = lang === 'hi' ? `${dist} किमी` : `${dist} km`;

  let area = approxArea || 'Jaipur';
  if (!approxArea && loc) {
    if (/malviya/i.test(loc)) area = 'Malviya Nagar';
    else if (/bapu/i.test(loc)) area = 'Bapu Nagar';
    else if (/vaishali/i.test(loc)) area = 'Vaishali Nagar';
    else if (/c-scheme/i.test(loc)) area = 'C-Scheme';
    else if (/raja\s*park/i.test(loc)) area = 'Raja Park';
    else if (/mansarovar/i.test(loc)) area = 'Mansarovar';
    else if (/sms\s*hospital/i.test(loc)) area = 'SMS Hospital';
    else {
      // Strip any flat/house/plot/room numbers to preserve senior privacy
      const sanitized = loc.replace(/^(flat|house|plot|h\.no|room|no\.?)\s*[\w\d\-\/]+,?\s*/i, '').trim();
      const segments = sanitized.split(',');
      area = segments.find((s) => !/^\d/.test(s.trim()))?.trim() || 'Jaipur';
    }
  }

  const translatedArea = formatLocationDisplay(area, lang);
  return `${distStr}, ${translatedArea}`;
};

export * from './visitStateMachine';


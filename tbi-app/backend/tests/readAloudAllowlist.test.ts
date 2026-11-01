import {
  validateReadAloudText,
  FORBIDDEN_PATTERNS,
} from '../../frontend/mobile/src/services/readAloudAllowlist';

describe('Stage 13-3: Read-Aloud Allowlist and Privacy Rules', () => {
  describe('Strict Rejection of Forbidden Information', () => {
    test('rejects 4-digit visit code', () => {
      const text = 'Your visit with Riya is scheduled. The visit code is 4821. Please show this to the volunteer.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(false);
      expect(res.violations).toContain('SENSITIVE_CODE');
    });

    test('rejects 6-digit OTP', () => {
      const text = 'Welcome to Timebank India. Your OTP is 839201. Never share this with anyone.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(false);
      expect(res.violations).toContain('SENSITIVE_CODE');
    });

    test('rejects 4-digit Quick Login PIN', () => {
      const text = 'Security alert: Your quick access PIN is 1234.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(false);
      expect(res.violations).toContain('SENSITIVE_CODE');
    });

    test('rejects Indian PAN format (5 letters, 4 digits, 1 letter)', () => {
      const text = 'Verification details: PAN number ABCDE1234F submitted for verification.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(false);
      expect(res.violations).toContain('PAN');
    });

    test('rejects 12-digit Aadhaar number with spaces or hyphens', () => {
      const text1 = 'Government ID record: 2345 6789 0123 verified.';
      const res1 = validateReadAloudText(text1);
      expect(res1.allowed).toBe(false);
      expect(res1.violations).toContain('AADHAAR');

      const text2 = 'Aadhaar: 234567890123.';
      const res2 = validateReadAloudText(text2);
      expect(res2.allowed).toBe(false);
      expect(res2.violations).toContain('AADHAAR');
    });

    test('rejects 10-digit phone numbers and +91 formatted numbers', () => {
      const text1 = 'Contact volunteer directly at 9876543210.';
      const res1 = validateReadAloudText(text1);
      expect(res1.allowed).toBe(false);
      expect(res1.violations).toContain('PHONE_NUMBER');

      const text2 = 'Helpline number is +91 9829012345 for emergencies.';
      const res2 = validateReadAloudText(text2);
      expect(res2.allowed).toBe(false);
      expect(res2.violations).toContain('PHONE_NUMBER');
    });

    test('rejects street and house address details of other people', () => {
      const text1 = 'Volunteer is heading to Flat 402 Sector 14.';
      const res1 = validateReadAloudText(text1);
      expect(res1.allowed).toBe(false);
      expect(res1.violations).toContain('STREET_ADDRESS');

      const text2 = 'Meeting location: House no 12 Lane 4.';
      const res2 = validateReadAloudText(text2);
      expect(res2.allowed).toBe(false);
      expect(res2.violations).toContain('STREET_ADDRESS');
    });
  });

  describe('Approval of Safe Screen Key Content (English & Hindi)', () => {
    test('approves safe Senior Home screen announcement (English)', () => {
      const text = 'Welcome to Timebank India Home. Tap the green microphone to speak your request, or tap Emergency SOS for immediate family help.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
      expect(res.violations).toHaveLength(0);
      expect(res.sanitizedText).toBe(text);
    });

    test('approves safe Senior Home screen announcement (Hindi)', () => {
      const text = 'टाइमबैंक इंडिया में आपका स्वागत है। सहायता मांगने के लिए माइक बटन दबाएं, या आपातकाल में एसओएस बटन दबाएं।';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
      expect(res.violations).toHaveLength(0);
    });

    test('approves safe Ask for Help instructions', () => {
      const text = 'Ask for help. Please speak clearly what assistance you need, such as grocery pickup, walking companion, or medicine delivery.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
    });

    test('approves safe Request Status announcement', () => {
      const text = 'Your request for Medicine Delivery has been accepted by volunteer Riya. She is on her way.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
    });

    test('approves safe Visit Details summary (without private codes or addresses)', () => {
      const text = 'Active visit with volunteer Riya. Duration: 1 hour. Service: Doctor Appointment Companion. Status: In Progress.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
    });

    test('approves safe Volunteer Details summary', () => {
      const text = 'Volunteer Profile: Riya Sharma. Verified Community Helper. Rating: 4.9 stars. 18 hours completed.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
    });

    test('approves safe SOS Explanation announcement', () => {
      const text = 'Emergency SOS sends an immediate alert to your trusted circle with your location. Use this button when you need urgent help.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
    });

    test('handles year numbers like 2026 without false-flagging as sensitive code', () => {
      const text = 'Timebank India community initiative established 2026. Supporting dignified senior care.';
      const res = validateReadAloudText(text);
      expect(res.allowed).toBe(true);
    });
  });
});

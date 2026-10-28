/**
 * Speech Service (Mock)
 *
 * Simulates speech-to-text without recording, storing, or sending any audio.
 * Does NOT require or import any native audio libraries to maintain
 * 100% compatibility with Expo Go.
 */

export interface MockSpeechResult {
  transcript: string;
  confidence: number;
}

export const speechService = {
  /**
   * Simulates listening to user's voice for 2 seconds and returns
   * a realistic assistive transcript in the requested language.
   */
  async simulateVoiceInput(lang: 'en' | 'hi' = 'en'): Promise<MockSpeechResult> {
    // 2-second simulated listening delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const transcript =
      lang === 'hi'
        ? 'कल सुबह मुझे टहलने के लिए एक साथी की ज़रूरत है।'
        : 'I need company for a walk tomorrow morning.';

    return {
      transcript,
      confidence: 0.98,
    };
  },
};

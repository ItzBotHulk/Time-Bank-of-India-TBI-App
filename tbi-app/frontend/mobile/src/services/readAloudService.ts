import * as Speech from 'expo-speech';
import { AppState, AppStateStatus } from 'react-native';
import { validateReadAloudText } from './readAloudAllowlist';

export type SpeechRate = 'slow' | 'normal';

export interface VoiceInfo {
  identifier: string;
  name: string;
  language: string;
  quality?: string;
}

class ReadAloudService {
  private cachedVoices: Speech.Voice[] | null = null;
  private isSpeakingInternal: boolean = false;
  private currentListener: ((isSpeaking: boolean) => void) | null = null;
  private speechRate: SpeechRate = 'normal';
  private appStateSubscription: any = null;

  constructor() {
    // Listen for app state changes (incoming calls, backgrounding, lock screen)
    this.appStateSubscription = AppState.addEventListener('change', this.handleAppStateChange);
  }

  private handleAppStateChange = (nextState: AppStateStatus) => {
    if (nextState === 'background' || nextState === 'inactive') {
      this.stop();
    }
  };

  /**
   * Loads all voices available on the device
   */
  public async loadAvailableVoices(): Promise<Speech.Voice[]> {
    try {
      const voices = await Speech.getAvailableVoicesAsync();
      this.cachedVoices = voices || [];
      return this.cachedVoices;
    } catch {
      this.cachedVoices = [];
      return [];
    }
  }

  /**
   * Checks if a native Hindi voice is installed on the device
   */
  public async isHindiVoiceAvailable(): Promise<boolean> {
    if (!this.cachedVoices) {
      await this.loadAvailableVoices();
    }
    const hasHindi = (this.cachedVoices || []).some(
      v => v.language.toLowerCase().startsWith('hi')
    );
    return hasHindi;
  }

  /**
   * Finds the best voice identifier for the requested language ('en' | 'hi')
   */
  public async getBestVoice(language: 'en' | 'hi'): Promise<string | undefined> {
    if (!this.cachedVoices) {
      await this.loadAvailableVoices();
    }

    const voices = this.cachedVoices || [];

    if (language === 'hi') {
      // Prioritize hi-IN
      const hiIn = voices.find(v => v.language.toLowerCase().replace('_', '-') === 'hi-in');
      if (hiIn) return hiIn.identifier;
      const anyHi = voices.find(v => v.language.toLowerCase().startsWith('hi'));
      return anyHi ? anyHi.identifier : undefined;
    } else {
      // English: prefer en-IN or en-US
      const enIn = voices.find(v => v.language.toLowerCase().replace('_', '-') === 'en-in');
      if (enIn) return enIn.identifier;
      const enUS = voices.find(v => v.language.toLowerCase().replace('_', '-') === 'en-us');
      if (enUS) return enUS.identifier;
      const anyEn = voices.find(v => v.language.toLowerCase().startsWith('en'));
      return anyEn ? anyEn.identifier : undefined;
    }
  }

  public setSpeechRate(rate: SpeechRate) {
    this.speechRate = rate;
  }

  public getSpeechRate(): SpeechRate {
    return this.speechRate;
  }

  /**
   * Returns whether speech is currently in progress
   */
  public isSpeaking(): boolean {
    return this.isSpeakingInternal;
  }

  /**
   * Stops any ongoing speech immediately
   */
  public async stop(): Promise<void> {
    try {
      await Speech.stop();
    } catch {}
    this.isSpeakingInternal = false;
    if (this.currentListener) {
      this.currentListener(false);
    }
  }

  /**
   * Speaks the given text safely after running through the privacy allowlist.
   *
   * @param text The safe text to read
   * @param language 'en' or 'hi'
   * @param onStateChange callback indicating whether speech is currently active
   * @param onWarning optional callback for alerts (e.g. no Hindi voice, muted hint)
   */
  public async speakText(params: {
    text: string;
    language: 'en' | 'hi';
    onStateChange?: (speaking: boolean) => void;
    onWarning?: (message: string) => void;
  }): Promise<boolean> {
    const { text, language, onStateChange, onWarning } = params;

    // 1. If already speaking, stop first (toggling or rapid tap protection)
    if (this.isSpeakingInternal) {
      await this.stop();
      return false;
    }

    // 2. Strict Privacy Allowlist Check
    const validation = validateReadAloudText(text);
    if (!validation.allowed) {
      console.warn('[ReadAloudService] Blocked unsafe speech:', validation.violations);
      if (onWarning) {
        onWarning('Content contains sensitive information and cannot be read aloud.');
      }
      return false;
    }

    // 3. For Hindi, verify Hindi voice exists rather than reading with wrong English voice
    if (language === 'hi') {
      const hasHi = await this.isHindiVoiceAvailable();
      if (!hasHi) {
        if (onWarning) {
          onWarning(
            'आपके फ़ोन में हिंदी आवाज़ स्थापित नहीं है। कृपया फ़ोन सेटिंग्स से हिंदी आवाज़ चालू करें।'
          );
        }
        return false;
      }
    }

    // 4. Rate mapping (Slow = 0.75, Normal = 1.0)
    const rate = this.speechRate === 'slow' ? 0.75 : 1.0;
    const voiceIdentifier = await this.getBestVoice(language);

    this.currentListener = onStateChange || null;
    this.isSpeakingInternal = true;
    if (this.currentListener) {
      this.currentListener(true);
    }

    try {
      Speech.speak(validation.sanitizedText || text, {
        language: language === 'hi' ? 'hi-IN' : 'en-IN',
        voice: voiceIdentifier,
        rate,
        pitch: 1.0,
        onDone: () => {
          this.isSpeakingInternal = false;
          if (this.currentListener) {
            this.currentListener(false);
          }
        },
        onStopped: () => {
          this.isSpeakingInternal = false;
          if (this.currentListener) {
            this.currentListener(false);
          }
        },
        onError: () => {
          this.isSpeakingInternal = false;
          if (this.currentListener) {
            this.currentListener(false);
          }
        },
      });
      return true;
    } catch (err: any) {
      this.isSpeakingInternal = false;
      if (this.currentListener) {
        this.currentListener(false);
      }
      if (onWarning) {
        onWarning('Audio playback error. Please check device volume.');
      }
      return false;
    }
  }

  public destroy() {
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
    }
    this.stop();
  }
}

export const readAloudService = new ReadAloudService();

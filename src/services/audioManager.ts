export interface AudioSettings {
  rate: number;
  volume: number;
  voiceURI: string;
  muted: boolean;
}

class AudioManagerClass {
  private settings: AudioSettings = {
    rate: 1.0,
    volume: 1.0,
    voiceURI: '',
    muted: false,
  };
  private currentText = '';
  private isSpeakingState = false;
  private isPausedState = false;
  private listeners = new Set<() => void>();

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public getVietnameseVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    const voices = window.speechSynthesis.getVoices();
    const vi = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
    return vi.length > 0 ? vi : voices.slice(0, 6);
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...partial };
    if (this.settings.muted) {
      this.stop();
    }
    this.emit();
  }

  public getState() {
    return {
      isSpeaking: this.isSpeakingState,
      isPaused: this.isPausedState,
      currentText: this.currentText,
      settings: this.settings,
      hasVietnameseVoice: this.getVietnameseVoices().some((v) => v.lang.toLowerCase().startsWith('vi')),
    };
  }

  public subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  public speak(text: string) {
    this.currentText = text;
    if (!this.isSupported() || this.settings.muted || !text.trim()) {
      this.isSpeakingState = false;
      this.isPausedState = false;
      this.emit();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = this.settings.rate;
    utterance.volume = this.settings.volume;

    const voices = this.getVietnameseVoices();
    if (this.settings.voiceURI) {
      const selected = voices.find((v) => v.voiceURI === this.settings.voiceURI);
      if (selected) utterance.voice = selected;
    } else {
      const defaultVi = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
      if (defaultVi) utterance.voice = defaultVi;
    }

    utterance.onstart = () => {
      this.isSpeakingState = true;
      this.isPausedState = false;
      this.emit();
    };
    utterance.onend = () => {
      this.isSpeakingState = false;
      this.isPausedState = false;
      this.emit();
    };
    utterance.onerror = () => {
      this.isSpeakingState = false;
      this.isPausedState = false;
      this.emit();
    };

    window.speechSynthesis.speak(utterance);
    this.isSpeakingState = true;
    this.isPausedState = false;
    this.emit();
  }

  public pause() {
    if (!this.isSupported()) return;
    window.speechSynthesis.pause();
    this.isPausedState = true;
    this.emit();
  }

  public resume() {
    if (!this.isSupported()) return;
    window.speechSynthesis.resume();
    this.isPausedState = false;
    this.emit();
  }

  public stop() {
    if (!this.isSupported()) return;
    window.speechSynthesis.cancel();
    this.isSpeakingState = false;
    this.isPausedState = false;
    this.emit();
  }
}

export const AudioManager = new AudioManagerClass();

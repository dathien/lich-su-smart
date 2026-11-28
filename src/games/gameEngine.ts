import { db, type GameScoreRecord } from '../storage/db';
import { GAMES_CATALOG, type GameDefinition } from './gamesCatalog';

// ==================== TYPES ====================

export type GamePlayMode = 'study' | 'challenge' | 'classroom';

export interface GameReviewItem {
  id: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface GameResultPayload {
  score: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  bestStreak: number;
  durationSec: number;
  reviewItems: GameReviewItem[];
  teamScores?: { teamA: number; teamB: number };
}

export interface GamePersonalStats {
  bestScore: number;
  maxScore: number;
  bestAccuracy: number;
  stars: 0 | 1 | 2 | 3;
  playCount: number;
  lastPlayedAt?: string;
}

export interface GameBadgeDefinition {
  id: string;
  title: string;
  description: string;
  iconKey: 'award' | 'clock' | 'map' | 'gem' | 'users' | 'landmark' | 'crown';
  checkUnlocked: (statsMap: Record<string, GamePersonalStats>, scores: GameScoreRecord[]) => boolean;
}

// ==================== 1. GAME AUDIO MANAGER (WEB AUDIO SYNTHESIS) ====================

const SOUND_PREF_KEY = 'hs3d_game_sound_enabled_v1';

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;

  constructor() {
    try {
      const saved = localStorage.getItem(SOUND_PREF_KEY);
      if (saved !== null) this.enabled = saved === 'true';
    } catch {
      this.enabled = true;
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      localStorage.setItem(SOUND_PREF_KEY, String(next));
    } catch {
      // Safe no-op
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainLevel = 0.08, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCorrect() {
    this.playTone(523.25, 0.14, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 0.24, 'sine', 0.07, 0.14);
  }

  playWrong() {
    this.playTone(240, 0.16, 'sawtooth', 0.05, 0);
    this.playTone(195, 0.22, 'triangle', 0.055, 0.1);
  }

  playConnect() {
    this.playTone(440, 0.09, 'sine', 0.06, 0);
    this.playTone(587.33, 0.14, 'triangle', 0.07, 0.05);
  }

  playFlip() {
    this.playTone(360, 0.07, 'sine', 0.045, 0);
  }

  playReveal() {
    this.playTone(493.88, 0.1, 'sine', 0.055, 0);
    this.playTone(622.25, 0.14, 'sine', 0.05, 0.06);
  }

  playVictory() {
    this.playTone(523.25, 0.16, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.08, 0.1);
    this.playTone(783.99, 0.18, 'triangle', 0.085, 0.2);
    this.playTone(1046.5, 0.36, 'sine', 0.09, 0.32);
  }
}

export const GameAudioManager = new GameAudioEngine();

// ==================== 2. SCORE & STAR MANAGER ====================

export const GameScoreManager = {
  computeAccuracy(correct: number, wrong: number, score?: number, maxScore?: number): number {
    const total = correct + wrong;
    if (total > 0) return Math.round((correct / total) * 100);
    if (score !== undefined && maxScore && maxScore > 0) {
      return Math.min(100, Math.max(0, Math.round((score / maxScore) * 100)));
    }
    return 0;
  },

  computeStars(score: number, maxScore: number): 0 | 1 | 2 | 3 {
    if (maxScore <= 0 || score <= 0) return 0;
    const ratio = score / maxScore;
    if (ratio >= 0.88) return 3;
    if (ratio >= 0.68) return 2;
    if (ratio >= 0.4) return 1;
    return 0;
  },

  formatDuration(sec: number): string {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    if (mins <= 0) return `${rem} giây`;
    return `${mins} phút ${rem < 10 ? '0' : ''}${rem} giây`;
  },
};

// ==================== 3. ACHIEVEMENT & BADGE MANAGER ====================

export const GAME_BADGES: GameBadgeDefinition[] = [
  {
    id: 'nha_su_hoc_tre',
    title: 'Nhà sử học trẻ',
    description: 'Hoàn thành ít nhất 3 trò chơi lịch sử khác nhau.',
    iconKey: 'award',
    checkUnlocked: (statsMap) => Object.values(statsMap).filter((s) => s.playCount > 0).length >= 3,
  },
  {
    id: 'bac_thay_nien_dai',
    title: 'Bậc thầy niên đại',
    description: 'Đạt từ 80% điểm trở lên ở Ghép sự kiện – niên đại hoặc Sắp xếp dòng thời gian.',
    iconKey: 'clock',
    checkUnlocked: (statsMap) => {
      const ids = ['g03-ghep-su-kien-nien-dai', 'g04-sap-xep-dong-thoi-gian', 'g12-hanh-trinh-xuyen-thoi-gian'];
      return ids.some((id) => (statsMap[id]?.bestAccuracy ?? 0) >= 80);
    },
  },
  {
    id: 'chuyen_gia_ban_do',
    title: 'Chuyên gia bản đồ',
    description: 'Đạt từ 75% điểm trở lên ở Tìm địa danh trên bản đồ hoặc Truy tìm dấu tích.',
    iconKey: 'map',
    checkUnlocked: (statsMap) => {
      const ids = ['g05-tim-dia-danh-ban-do', 'g19-truy-tim-dau-tich'];
      return ids.some((id) => (statsMap[id]?.bestAccuracy ?? 0) >= 75);
    },
  },
  {
    id: 'nha_khao_co',
    title: 'Nhà khảo cổ tài năng',
    description: 'Đạt từ 80% điểm trở lên ở Giải mã hiện vật, Khám phá bảo tàng hoặc Ghép hình di sản.',
    iconKey: 'gem',
    checkUnlocked: (statsMap) => {
      const ids = ['g02-giai-ma-hien-vat', 'g10-kham-pha-bao-tang', 'g13-ghep-hinh-di-san'];
      return ids.some((id) => (statsMap[id]?.bestAccuracy ?? 0) >= 80);
    },
  },
  {
    id: 'bac_thay_danh_nhan',
    title: 'Bậc thầy danh nhân',
    description: 'Đạt từ 80% điểm trở lên ở Ai là nhân vật lịch sử? hoặc Nối nhân vật với sự kiện.',
    iconKey: 'users',
    checkUnlocked: (statsMap) => {
      const ids = ['g01-ai-la-nhan-vat', 'g08-noi-nhan-vat-su-kien'];
      return ids.some((id) => (statsMap[id]?.bestAccuracy ?? 0) >= 80);
    },
  },
  {
    id: 'nguoi_kham_pha_di_san',
    title: 'Người khám phá di sản',
    description: 'Chinh phục ít nhất 3 trò chơi thuộc chủ đề Di sản & Bản đồ.',
    iconKey: 'landmark',
    checkUnlocked: (statsMap) => {
      const heritageIds = GAMES_CATALOG.filter((g) => g.category === 'di_san').map((g) => g.id);
      return heritageIds.filter((id) => (statsMap[id]?.playCount ?? 0) > 0).length >= 3;
    },
  },
  {
    id: 'chinh_phuc_lich_su',
    title: 'Chinh phục lịch sử',
    description: 'Đạt 3 sao ở ít nhất 5 trò chơi hoặc hoàn thành từ 10 trò chơi trở lên.',
    iconKey: 'crown',
    checkUnlocked: (statsMap) => {
      const vals = Object.values(statsMap);
      const threeStars = vals.filter((v) => v.stars === 3).length;
      const played = vals.filter((v) => v.playCount > 0).length;
      return threeStars >= 5 || played >= 10;
    },
  },
];

export const AchievementManager = {
  buildStatsMap(scores: GameScoreRecord[]): Record<string, GamePersonalStats> {
    const map: Record<string, GamePersonalStats> = {};
    for (const rec of scores) {
      const pct = rec.maxScore > 0 ? Math.min(100, Math.round((rec.score / rec.maxScore) * 100)) : 0;
      const stars = GameScoreManager.computeStars(rec.score, rec.maxScore);
      const prev = map[rec.gameId];
      if (!prev) {
        map[rec.gameId] = {
          bestScore: rec.score,
          maxScore: rec.maxScore,
          bestAccuracy: pct,
          stars,
          playCount: 1,
          lastPlayedAt: rec.playedAt,
        };
      } else {
        map[rec.gameId] = {
          bestScore: Math.max(prev.bestScore, rec.score),
          maxScore: Math.max(prev.maxScore, rec.maxScore),
          bestAccuracy: Math.max(prev.bestAccuracy, pct),
          stars: Math.max(prev.stars, stars) as 0 | 1 | 2 | 3,
          playCount: prev.playCount + 1,
          lastPlayedAt: rec.playedAt > (prev.lastPlayedAt ?? '') ? rec.playedAt : prev.lastPlayedAt,
        };
      }
    }
    return map;
  },

  getUnlockedBadges(statsMap: Record<string, GamePersonalStats>, scores: GameScoreRecord[]): GameBadgeDefinition[] {
    return GAME_BADGES.filter((b) => b.checkUnlocked(statsMap, scores));
  },
};

// ==================== 4. STORAGE & UTILITIES ====================

export const GameStorageManager = {
  async loadAllScores(): Promise<GameScoreRecord[]> {
    try {
      return await db.gameScores.toArray();
    } catch {
      return [];
    }
  },

  async saveScore(game: GameDefinition, result: GameResultPayload): Promise<GameScoreRecord> {
    const rec: GameScoreRecord = {
      gameId: game.id,
      gameName: game.title,
      grade: game.grades[0],
      score: Math.round(result.score),
      maxScore: Math.round(result.maxScore),
      durationSec: Math.max(1, Math.round(result.durationSec)),
      playedAt: new Date().toISOString(),
    };
    await db.gameScores.add(rec);
    return rec;
  },
};

/** Fisher-Yates unbiased shuffle for fresh rounds */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

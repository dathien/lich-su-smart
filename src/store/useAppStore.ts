import { create } from 'zustand';
import type { AppRoute, GradeLevel } from '../types/history';
import { db, type LessonProgressRecord } from '../storage/db';

interface AppState {
  route: AppRoute;
  activeLessonId: string;
  activeSceneId: string;
  activeExhibitId: string | null;
  activeGradeFilter: GradeLevel | 'all';
  presentationMode: boolean;
  progressMap: Record<string, LessonProgressRecord>;
  lastVisitedLessonId: string | null;
  showInstallModal: boolean;

  navigate: (route: AppRoute, params?: { lessonId?: string; sceneId?: string; exhibitId?: string | null; grade?: GradeLevel | 'all' }) => void;
  setPresentationMode: (val: boolean) => void;
  setShowInstallModal: (val: boolean) => void;
  hydrateProgress: () => Promise<void>;
  updateLocalProgress: (record: LessonProgressRecord) => void;
}

export const useAppStore = create<AppState>((set) => ({
  route: 'home',
  activeLessonId: 'ls10-b1',
  activeSceneId: 'scene-dong-son',
  activeExhibitId: null,
  activeGradeFilter: 'all',
  presentationMode: false,
  progressMap: {},
  lastVisitedLessonId: null,
  showInstallModal: false,

  navigate: (route, params) => {
    set((state) => ({
      route,
      activeLessonId: params?.lessonId ?? state.activeLessonId,
      activeSceneId: params?.sceneId ?? state.activeSceneId,
      activeExhibitId: params?.exhibitId !== undefined ? params.exhibitId : state.activeExhibitId,
      activeGradeFilter: params?.grade ?? state.activeGradeFilter,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  setPresentationMode: (val) => set({ presentationMode: val }),
  setShowInstallModal: (val) => set({ showInstallModal: val }),

  hydrateProgress: async () => {
    try {
      const records = await db.lessonProgress.toArray();
      const map: Record<string, LessonProgressRecord> = {};
      let latest: LessonProgressRecord | null = null;
      for (const r of records) {
        map[r.lessonId] = r;
        if (!latest || r.lastVisitedAt > latest.lastVisitedAt) {
          latest = r;
        }
      }
      set({
        progressMap: map,
        lastVisitedLessonId: latest?.lessonId ?? null,
      });
    } catch {
      // Safe fallback if IndexedDB unavailable
    }
  },

  updateLocalProgress: (record) =>
    set((state) => ({
      progressMap: { ...state.progressMap, [record.lessonId]: record },
      lastVisitedLessonId: record.lessonId,
    })),
}));

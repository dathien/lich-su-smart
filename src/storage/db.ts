import Dexie, { type Table } from 'dexie';
import type {
  AssignmentRecord,
  ClassroomRecord,
  DeduplicationAuditRecord,
  ExamDocument,
  ExamMatrix,
  HistoricalMapStory,
  HistoricalSource,
  HistoricalStimulus,
  MapLearningProgressRecord,
  QuestionDraftRecord,
  QuestionItem,
  QuestionVersionRecord,
  StudentRecord,
  SubmissionRecord,
} from '../types/history';

export interface LessonProgressRecord {
  lessonId: string;
  completed: boolean;
  progressPercent: number;
  quizScore?: number;
  lastVisitedAt: string;
  notes: string;
  completedTasks: string[];
}

export interface GameScoreRecord {
  id?: number;
  gameId: string;
  gameName: string;
  grade: number;
  score: number;
  maxScore: number;
  durationSec: number;
  playedAt: string;
}

export interface FlashcardSRSRecord {
  cardId: string;
  box: number; // 1 to 5 Leitner box
  nextReviewAt: string;
  lastReviewedAt: string;
  correctCount: number;
  wrongCount: number;
}

export interface OfflinePackRecord {
  packId: string;
  label: string;
  downloadedAt: string;
  sizeKB: number;
}

class HistorySmartDB extends Dexie {
  lessonProgress!: Table<LessonProgressRecord, string>;
  customQuestions!: Table<QuestionItem, string>;
  exams!: Table<ExamDocument, string>;
  matrices!: Table<ExamMatrix, string>;
  classrooms!: Table<ClassroomRecord, string>;
  students!: Table<StudentRecord, string>;
  assignments!: Table<AssignmentRecord, string>;
  submissions!: Table<SubmissionRecord, string>;
  gameScores!: Table<GameScoreRecord, number>;
  flashcardSRS!: Table<FlashcardSRSRecord, string>;
  customSources!: Table<HistoricalSource, string>;
  offlinePacks!: Table<OfflinePackRecord, string>;
  questionVersions!: Table<QuestionVersionRecord, string>;
  stimulusLibrary!: Table<HistoricalStimulus, string>;
  dedupAuditLog!: Table<DeduplicationAuditRecord, string>;
  questionDrafts!: Table<QuestionDraftRecord, string>;
  customHistoricalMaps!: Table<HistoricalMapStory, string>;
  mapProgress!: Table<MapLearningProgressRecord, string>;

  constructor() {
    super('HistorySmart3D_DB_v1');
    this.version(1).stores({
      lessonProgress: 'lessonId, completed, lastVisitedAt',
      customQuestions: 'id, grade, lessonId, type, level, verificationStatus',
      exams: 'id, grade, updatedAt',
      matrices: 'id, grade, updatedAt',
      classrooms: 'id, grade, name',
      students: 'id, classId, studentCode',
      assignments: 'id, classId, examId, status',
      submissions: 'id, assignmentId, classId, studentId, submittedAt',
      gameScores: '++id, gameId, grade, playedAt',
      flashcardSRS: 'cardId, box, nextReviewAt',
      customSources: 'id, type, grade',
      offlinePacks: 'packId, downloadedAt',
    });
    this.version(2).stores({
      lessonProgress: 'lessonId, completed, lastVisitedAt',
      customQuestions: 'id, grade, lessonId, type, level, verificationStatus, lifecycleStatus, stimulusId',
      exams: 'id, grade, updatedAt',
      matrices: 'id, grade, updatedAt',
      classrooms: 'id, grade, name',
      students: 'id, classId, studentCode',
      assignments: 'id, classId, examId, status',
      submissions: 'id, assignmentId, classId, studentId, submittedAt',
      gameScores: '++id, gameId, grade, playedAt',
      flashcardSRS: 'cardId, box, nextReviewAt',
      customSources: 'id, type, grade',
      offlinePacks: 'packId, downloadedAt',
      questionVersions: 'id, questionId, version, savedAt',
      stimulusLibrary: 'id, grade, kind, updatedAt',
      dedupAuditLog: 'id, primaryQuestionId, relatedQuestionId, groupClass, processedAt',
      questionDrafts: 'draftKey, questionId, savedAt',
    });
    this.version(3).stores({
      lessonProgress: 'lessonId, completed, lastVisitedAt',
      customQuestions: 'id, grade, lessonId, type, level, verificationStatus, lifecycleStatus, stimulusId',
      exams: 'id, grade, updatedAt',
      matrices: 'id, grade, updatedAt',
      classrooms: 'id, grade, name',
      students: 'id, classId, studentCode',
      assignments: 'id, classId, examId, status',
      submissions: 'id, assignmentId, classId, studentId, submittedAt',
      gameScores: '++id, gameId, grade, playedAt',
      flashcardSRS: 'cardId, box, nextReviewAt',
      customSources: 'id, type, grade',
      offlinePacks: 'packId, downloadedAt',
      questionVersions: 'id, questionId, version, savedAt',
      stimulusLibrary: 'id, grade, kind, updatedAt',
      dedupAuditLog: 'id, primaryQuestionId, relatedQuestionId, groupClass, processedAt',
      questionDrafts: 'draftKey, questionId, savedAt',
      customHistoricalMaps: 'id, grade, lessonId, mapCategory, updatedAt',
      mapProgress: 'mapId, grade, completed, lastStudiedAt',
    });
  }
}

export const db = new HistorySmartDB();

export const StorageManager = {
  async saveLessonProgress(record: Partial<LessonProgressRecord> & { lessonId: string }) {
    const existing = await db.lessonProgress.get(record.lessonId);
    const merged: LessonProgressRecord = {
      lessonId: record.lessonId,
      completed: record.completed ?? existing?.completed ?? false,
      progressPercent: record.progressPercent ?? existing?.progressPercent ?? 25,
      quizScore: record.quizScore ?? existing?.quizScore,
      lastVisitedAt: new Date().toISOString(),
      notes: record.notes ?? existing?.notes ?? '',
      completedTasks: record.completedTasks ?? existing?.completedTasks ?? [],
    };
    await db.lessonProgress.put(merged);
    return merged;
  },

  async saveMapProgress(
    story: {
      id: string;
      title: string;
      grade: 10 | 11 | 12;
      totalLandmarks: number;
      totalStages: number;
      totalTasks: number;
    },
    update: Partial<MapLearningProgressRecord>,
  ): Promise<MapLearningProgressRecord> {
    const existing = await db.mapProgress.get(story.id);
    const exploredLandmarkIds = Array.from(
      new Set([...(existing?.exploredLandmarkIds ?? []), ...(update.exploredLandmarkIds ?? [])]),
    );
    const completedStageIds = Array.from(
      new Set([...(existing?.completedStageIds ?? []), ...(update.completedStageIds ?? [])]),
    );
    const completedTaskIds = Array.from(
      new Set([...(existing?.completedTaskIds ?? []), ...(update.completedTaskIds ?? [])]),
    );
    const challengeScore = Math.max(existing?.challengeScore ?? 0, update.challengeScore ?? 0);
    const challengeMaxScore = Math.max(existing?.challengeMaxScore ?? 0, update.challengeMaxScore ?? 0);
    const studySeconds = (existing?.studySeconds ?? 0) + (update.studySeconds ?? 0);

    const landmarkRatio = story.totalLandmarks > 0 ? Math.min(1, exploredLandmarkIds.length / story.totalLandmarks) : 1;
    const stageRatio = story.totalStages > 0 ? Math.min(1, completedStageIds.length / story.totalStages) : 1;
    const taskRatio = story.totalTasks > 0 ? Math.min(1, completedTaskIds.length / story.totalTasks) : 1;
    const challengeRatio = challengeMaxScore > 0 ? Math.min(1, challengeScore / challengeMaxScore) : 0;

    // Never mark complete simply for opening a map: require real engagement across stages, landmarks, and tasks/challenges
    const weighted = Math.round(
      landmarkRatio * 30 + stageRatio * 30 + taskRatio * 25 + challengeRatio * 15,
    );
    const progressPercent = Math.min(100, Math.max(0, weighted));
    const completed =
      stageRatio >= 0.75 &&
      landmarkRatio >= 0.6 &&
      (story.totalTasks === 0 || taskRatio >= 0.5) &&
      progressPercent >= 75;

    const merged: MapLearningProgressRecord = {
      mapId: story.id,
      mapTitle: story.title,
      grade: story.grade,
      exploredLandmarkIds,
      completedStageIds,
      completedTaskIds,
      challengeScore,
      challengeMaxScore,
      studySeconds,
      progressPercent,
      completed,
      lastStudiedAt: new Date().toISOString(),
    };
    await db.mapProgress.put(merged);
    return merged;
  },

  async saveCustomMap(story: HistoricalMapStory): Promise<HistoricalMapStory> {
    const prepared: HistoricalMapStory = {
      ...story,
      isCustomTeacherMap: true,
      updatedAt: new Date().toISOString(),
    };
    await db.customHistoricalMaps.put(prepared);
    return prepared;
  },

  async deleteCustomMap(mapId: string): Promise<void> {
    await db.customHistoricalMaps.delete(mapId);
  },

  async getAllCustomMaps(): Promise<HistoricalMapStory[]> {
    return db.customHistoricalMaps.orderBy('updatedAt').reverse().toArray();
  },

  async exportFullBackup(): Promise<string> {
    const backup = {
      app: 'HISTORY SMART 3D',
      version: 3,
      exportedAt: new Date().toISOString(),
      data: {
        lessonProgress: await db.lessonProgress.toArray(),
        customQuestions: await db.customQuestions.toArray(),
        exams: await db.exams.toArray(),
        matrices: await db.matrices.toArray(),
        classrooms: await db.classrooms.toArray(),
        students: await db.students.toArray(),
        assignments: await db.assignments.toArray(),
        submissions: await db.submissions.toArray(),
        gameScores: await db.gameScores.toArray(),
        flashcardSRS: await db.flashcardSRS.toArray(),
        customSources: await db.customSources.toArray(),
        questionVersions: await db.questionVersions.toArray(),
        stimulusLibrary: await db.stimulusLibrary.toArray(),
        dedupAuditLog: await db.dedupAuditLog.toArray(),
        customHistoricalMaps: await db.customHistoricalMaps.toArray(),
        mapProgress: await db.mapProgress.toArray(),
      },
    };
    return JSON.stringify(backup, null, 2);
  },

  async importFullBackup(jsonString: string): Promise<{ ok: boolean; message: string }> {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || parsed.app !== 'HISTORY SMART 3D' || !parsed.data) {
        return { ok: false, message: 'Tệp sao lưu không đúng định dạng của HISTORY SMART 3D.' };
      }
      const d = parsed.data;
      await db.transaction(
        'rw',
        [
          db.lessonProgress,
          db.customQuestions,
          db.exams,
          db.matrices,
          db.classrooms,
          db.students,
          db.assignments,
          db.submissions,
          db.gameScores,
          db.flashcardSRS,
          db.customSources,
          db.questionVersions,
          db.stimulusLibrary,
          db.dedupAuditLog,
          db.customHistoricalMaps,
          db.mapProgress,
        ],
        async () => {
          if (Array.isArray(d.lessonProgress)) await db.lessonProgress.bulkPut(d.lessonProgress);
          if (Array.isArray(d.customQuestions)) await db.customQuestions.bulkPut(d.customQuestions);
          if (Array.isArray(d.exams)) await db.exams.bulkPut(d.exams);
          if (Array.isArray(d.matrices)) await db.matrices.bulkPut(d.matrices);
          if (Array.isArray(d.classrooms)) await db.classrooms.bulkPut(d.classrooms);
          if (Array.isArray(d.students)) await db.students.bulkPut(d.students);
          if (Array.isArray(d.assignments)) await db.assignments.bulkPut(d.assignments);
          if (Array.isArray(d.submissions)) await db.submissions.bulkPut(d.submissions);
          if (Array.isArray(d.gameScores)) await db.gameScores.bulkPut(d.gameScores);
          if (Array.isArray(d.flashcardSRS)) await db.flashcardSRS.bulkPut(d.flashcardSRS);
          if (Array.isArray(d.customSources)) await db.customSources.bulkPut(d.customSources);
          if (Array.isArray(d.questionVersions)) await db.questionVersions.bulkPut(d.questionVersions);
          if (Array.isArray(d.stimulusLibrary)) await db.stimulusLibrary.bulkPut(d.stimulusLibrary);
          if (Array.isArray(d.dedupAuditLog)) await db.dedupAuditLog.bulkPut(d.dedupAuditLog);
          if (Array.isArray(d.customHistoricalMaps)) await db.customHistoricalMaps.bulkPut(d.customHistoricalMaps);
          if (Array.isArray(d.mapProgress)) await db.mapProgress.bulkPut(d.mapProgress);
        },
      );
      return { ok: true, message: 'Khôi phục dữ liệu thành công.' };
    } catch {
      return { ok: false, message: 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại tệp sao lưu.' };
    }
  },

  async estimateStorageUsage(): Promise<{ usedMB: string; quotaMB: string }> {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      const used = ((est.usage ?? 0) / (1024 * 1024)).toFixed(2);
      const quota = ((est.quota ?? 0) / (1024 * 1024)).toFixed(0);
      return { usedMB: used, quotaMB: quota };
    }
    return { usedMB: '0.00', quotaMB: '—' };
  },
};


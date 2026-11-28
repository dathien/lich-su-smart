import type {
  DeduplicationAuditRecord,
  GradeLevel,
  QuestionDraftRecord,
  QuestionItem,
  QuestionLifecycleStatus,
  QuestionVersionRecord,
} from '../types/history';
import { db } from '../storage/db';
import { DEFAULT_QUESTION_BANK, INITIAL_DEDUP_AUDIT_RECORDS } from './questionBankData';
import { QuestionDeduplicationEngine, type DuplicateCandidate } from './questionDeduplicationEngine';
import { QuestionQualityEngine } from './questionQualityEngine';

export interface QuestionBankBackupPayload {
  schema: 'HistorySmart3D_QuestionBank_v2';
  exportedAt: string;
  questions: QuestionItem[];
  versions: QuestionVersionRecord[];
  auditRecords: DeduplicationAuditRecord[];
}

export const QuestionVersionManager = {
  async recordVersion(question: QuestionItem, summary: string): Promise<QuestionVersionRecord> {
    const existing = await db.questionVersions.where('questionId').equals(question.id).toArray();
    const nextVersion = existing.reduce((max, v) => Math.max(max, v.version), 0) + 1;
    const record: QuestionVersionRecord = {
      id: `ver-${question.id}-v${nextVersion}-${Date.now()}`,
      questionId: question.id,
      version: nextVersion,
      savedAt: new Date().toISOString(),
      summary,
      snapshot: structuredClone({ ...question, version: nextVersion }),
    };
    await db.questionVersions.put(record);
    return record;
  },

  async getHistory(questionId: string): Promise<QuestionVersionRecord[]> {
    const rows = await db.questionVersions.where('questionId').equals(questionId).toArray();
    return rows.sort((a, b) => b.version - a.version);
  },

  async getAllVersions(): Promise<QuestionVersionRecord[]> {
    const rows = await db.questionVersions.toArray();
    return rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  },

  async restoreVersion(versionRecord: QuestionVersionRecord): Promise<QuestionItem> {
    const restored: QuestionItem = {
      ...structuredClone(versionRecord.snapshot),
      updatedAt: new Date().toISOString(),
      lifecycleStatus: 'active',
    };
    await QuestionStorageManager.saveQuestion(restored, `Khôi phục từ phiên bản v${versionRecord.version}`);
    return restored;
  },
};

export const QuestionStorageManager = {
  /** Merge seed bank with persisted overrides/custom items from Dexie */
  async getAllQuestions(includeInactive = true): Promise<QuestionItem[]> {
    const persisted = await db.customQuestions.toArray();
    const map = new Map<string, QuestionItem>();
    for (const q of DEFAULT_QUESTION_BANK) {
      map.set(q.id, q);
    }
    for (const q of persisted) {
      map.set(q.id, q);
    }
    const all = Array.from(map.values());
    if (includeInactive) return all;
    return all.filter((q) => (q.lifecycleStatus ?? 'active') === 'active');
  },

  async getActiveQuestions(): Promise<QuestionItem[]> {
    return this.getAllQuestions(false);
  },

  /**
   * Automatic non-destructive deduplication (§6):
   * - Group A (exact), Group B (shuffled options), Group D (same topic diff goal): resolved automatically with full audit log.
   * - Group C (near duplicate without conclusive evidence) & Group E (conflicting answer): safely quarantined out of exam generation without deleting or altering historical facts.
   */
  async runAutomaticDeduplication(): Promise<{ autoResolved: number; quarantined: number }> {
    const active = await this.getActiveQuestions();
    const candidates = QuestionDeduplicationEngine.analyzeBank(active);
    if (candidates.length === 0) return { autoResolved: 0, quarantined: 0 };

    const processedIds = new Set<string>();
    let autoResolved = 0;
    let quarantined = 0;

    for (const cand of candidates) {
      if (processedIds.has(cand.primary.id) || processedIds.has(cand.related.id)) continue;
      if (
        cand.groupClass === 'A_exact' ||
        cand.groupClass === 'B_shuffled_options' ||
        cand.groupClass === 'D_same_topic_diff_goal'
      ) {
        await this.applyDuplicateResolution(cand);
        processedIds.add(cand.related.id);
        autoResolved++;
      } else if (cand.groupClass === 'C_near_duplicate' || cand.groupClass === 'E_conflicting_answer') {
        await this.applyDuplicateResolution(cand);
        processedIds.add(cand.related.id);
        quarantined++;
      }
    }
    return { autoResolved, quarantined };
  },

  /** Strict §16 filter: ONLY clean, verified, non-quarantined, non-archived, answer-confirmed items enter auto exam generation */
  async getEligibleForExamGeneration(grade?: GradeLevel): Promise<QuestionItem[]> {
    const all = await this.getActiveQuestions();
    return all.filter((q) => {
      if (grade !== undefined && q.grade !== grade) return false;
      if (q.answerUnverified) return false;
      const report = QuestionQualityEngine.validateQuestion(q);
      return report.eligibleForAutoExam;
    });
  },

  async saveQuestion(
    item: QuestionItem,
    versionSummary = 'Cập nhật nội dung câu hỏi',
    options?: { skipAutoDedup?: boolean },
  ): Promise<QuestionItem> {
    const cleaned = QuestionQualityEngine.autoFixFormatting(item);
    const existing = await db.customQuestions.get(cleaned.id);
    const seed = DEFAULT_QUESTION_BANK.find((q) => q.id === cleaned.id);
    const prevVersion = existing?.version ?? seed?.version ?? 0;

    const record: QuestionItem = {
      ...cleaned,
      lifecycleStatus: cleaned.lifecycleStatus ?? 'active',
      version: prevVersion + 1,
      createdAt: cleaned.createdAt ?? existing?.createdAt ?? seed?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.customQuestions.put(record);
    await QuestionVersionManager.recordVersion(record, versionSummary);
    if (!options?.skipAutoDedup && record.lifecycleStatus === 'active') {
      await this.runAutomaticDeduplication();
    }
    return record;
  },

  async saveMany(items: QuestionItem[], summary = 'Nhập hàng loạt câu hỏi'): Promise<{ autoResolved: number; quarantined: number }> {
    for (const item of items) {
      await this.saveQuestion(item, summary, { skipAutoDedup: true });
    }
    return this.runAutomaticDeduplication();
  },

  /** Non-destructive status change (trash, archive, quarantine, restore to active) */
  async setLifecycleStatus(
    id: string,
    status: QuestionLifecycleStatus,
    summary?: string,
  ): Promise<QuestionItem | null> {
    const all = await this.getAllQuestions(true);
    const target = all.find((q) => q.id === id);
    if (!target) return null;
    const updated: QuestionItem = {
      ...target,
      lifecycleStatus: status,
      updatedAt: new Date().toISOString(),
    };
    await db.customQuestions.put(updated);
    await QuestionVersionManager.recordVersion(
      updated,
      summary ?? `Chuyển trạng thái sang ${status}`,
    );
    return updated;
  },

  async duplicateQuestion(source: QuestionItem): Promise<QuestionItem> {
    const now = new Date().toISOString();
    const copyId = `q-copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const copyOptions = source.options?.map((o, idx) => ({
      ...o,
      id: `${copyId}-opt-${idx}`,
    }));
    const correctOptionId =
      copyOptions && source.correctOption
        ? copyOptions.find((o) => o.key === source.correctOption)?.id
        : undefined;
    const copyStatements = source.statements?.map((s, idx) => ({
      ...s,
      id: `${copyId}-tf-${idx}`,
    }));

    const cloned: QuestionItem = {
      ...structuredClone(source),
      id: copyId,
      code: `${source.code}-COPY`,
      options: copyOptions,
      correctOptionId,
      statements: copyStatements,
      lifecycleStatus: 'active',
      usageCount: 0,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    return this.saveQuestion(cloned, `Nhân bản từ câu ${source.code}`);
  },

  /** Auto-save draft while teacher is editing */
  async saveDraft(draftKey: string, data: Partial<QuestionItem>, questionId?: string): Promise<void> {
    const record: QuestionDraftRecord = {
      draftKey,
      questionId,
      savedAt: new Date().toISOString(),
      data,
    };
    await db.questionDrafts.put(record);
  },

  async getDraft(draftKey: string): Promise<QuestionDraftRecord | undefined> {
    return db.questionDrafts.get(draftKey);
  },

  async clearDraft(draftKey: string): Promise<void> {
    await db.questionDrafts.delete(draftKey);
  },

  /** Deduplication audit log (includes the 11 audited legacy pairs + any new user-triggered resolutions) */
  async getDedupAuditLog(): Promise<DeduplicationAuditRecord[]> {
    const persisted = await db.dedupAuditLog.toArray();
    const map = new Map<string, DeduplicationAuditRecord>();
    for (const r of INITIAL_DEDUP_AUDIT_RECORDS) map.set(r.id, r);
    for (const r of persisted) map.set(r.id, r);
    return Array.from(map.values()).sort((a, b) => b.processedAt.localeCompare(a.processedAt));
  },

  async applyDuplicateResolution(candidate: DuplicateCandidate): Promise<DeduplicationAuditRecord> {
    const { updatedPrimary, updatedRelated, auditRecord } = QuestionDeduplicationEngine.resolveCandidate(candidate);
    await db.customQuestions.put(updatedPrimary);
    await db.customQuestions.put(updatedRelated);
    await QuestionVersionManager.recordVersion(updatedPrimary, `Xử lý trùng lặp: ${auditRecord.resolutionAction}`);
    await QuestionVersionManager.recordVersion(updatedRelated, `Xử lý trùng lặp: ${auditRecord.resolutionAction}`);
    await db.dedupAuditLog.put(auditRecord);
    return auditRecord;
  },

  async restoreFromAuditRecord(record: DeduplicationAuditRecord): Promise<void> {
    if (record.beforePrimary) {
      await db.customQuestions.put({
        ...record.beforePrimary,
        updatedAt: new Date().toISOString(),
      });
    }
    if (record.beforeRelated) {
      await db.customQuestions.put({
        ...record.beforeRelated,
        updatedAt: new Date().toISOString(),
      });
    }
    await db.dedupAuditLog.put({ ...record, restored: true });
  },

  /** Backup & Restore JSON specifically for the Question Bank */
  async exportQuestionBankJson(): Promise<string> {
    const [questions, versions, auditRecords] = await Promise.all([
      this.getAllQuestions(true),
      db.questionVersions.toArray(),
      this.getDedupAuditLog(),
    ]);
    const payload: QuestionBankBackupPayload = {
      schema: 'HistorySmart3D_QuestionBank_v2',
      exportedAt: new Date().toISOString(),
      questions,
      versions,
      auditRecords,
    };
    return JSON.stringify(payload, null, 2);
  },

  async importQuestionBankJson(rawJson: string): Promise<{ importedCount: number }> {
    const parsed = JSON.parse(rawJson) as Partial<QuestionBankBackupPayload>;
    if (!Array.isArray(parsed.questions)) {
      throw new Error('Tệp sao lưu JSON không hợp lệ (thiếu danh sách questions).');
    }
    let count = 0;
    for (const q of parsed.questions) {
      if (q && typeof q.id === 'string' && typeof q.content === 'string') {
        await db.customQuestions.put(q);
        count++;
      }
    }
    if (Array.isArray(parsed.versions)) {
      await db.questionVersions.bulkPut(parsed.versions);
    }
    if (Array.isArray(parsed.auditRecords)) {
      await db.dedupAuditLog.bulkPut(parsed.auditRecords);
    }
    return { importedCount: count };
  },
};

export const QuestionBankManager = QuestionStorageManager;

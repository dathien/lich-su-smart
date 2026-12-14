export type GradeLevel = 10 | 11 | 12;

export type VerificationStatus = 'verified' | 'illustrative_reconstruction' | 'pending_review';

export type CognitiveLevel = 'nhan_biet' | 'thong_hieu' | 'van_dung';

export type HistoryCompetency =
  | 'tim_hieu_lich_su'
  | 'nhan_thuc_tu_duy_lich_su'
  | 'van_dung_kien_thuc_ki_nang';

export type QuestionType =
  | 'mcq'
  | 'true_false_4'
  | 'essay'
  | 'source_analysis'
  | 'map_reading'
  | 'data_analysis';

export interface HistoricalSource {
  id: string;
  title: string;
  type: 'van_ban' | 'hinh_anh' | 'ban_do' | 'luoc_do' | 'bang_so_lieu' | 'hien_vat_3d' | 'tu_lieu_goc' | 'tu_lieu_thu_cap';
  era: string;
  grade?: GradeLevel;
  lessonId?: string;
  authorOrOrg: string;
  datePublished: string;
  license: string;
  verificationStatus: VerificationStatus;
  excerpt: string;
  fullText?: string;
  analysisPrompts: {
    reflects: string;
    period: string;
    origin: string;
    commentary: string;
    limitations: string;
  };
  isCustom?: boolean;
}

export interface TimelineEvent {
  id: string;
  year: number; // negative for BCE
  yearDisplay: string; // e.g., "Khoảng thế kỉ VII TCN" or "02/09/1945"
  isApproximate?: boolean;
  century: string;
  period: string;
  scope: 'vietnam' | 'world';
  grade: GradeLevel;
  lessonId: string;
  title: string;
  summary: string;
  significance: string;
  locationName?: string;
  coordinates?: [number, number]; // [lng, lat]
  characterIds?: string[];
  scene3DId?: string;
  sourceRef: string;
}

export interface HistoricalCharacter {
  id: string;
  name: string;
  years: string;
  scope: 'vietnam' | 'world';
  period: string;
  grade: GradeLevel;
  role: string;
  biography: string;
  historicalRole: string;
  contributions: string[];
  relatedEventIds: string[];
  timeline: { year: string; detail: string }[];
  sourceNote: string;
  verificationStatus: VerificationStatus;
  quizQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface FlashcardItem {
  id: string;
  category:
    | 'nhan_vat'
    | 'nien_dai'
    | 'su_kien'
    | 'dia_danh'
    | 'hien_vat'
    | 'khai_niem'
    | 'thanh_tuu'
    | 'y_nghia';
  grade: GradeLevel;
  lessonId: string;
  front: string;
  back: string;
  hint?: string;
  sourceRef: string;
}

export interface MindMapNode {
  id: string;
  label: string;
  note?: string;
  color?: string;
  children?: MindMapNode[];
}

export interface Activity2DConfig {
  id: string;
  type:
    | 'timeline_sort'
    | 'event_date_match'
    | 'character_event_match'
    | 'cause_effect_diagram'
    | 'source_analysis'
    | 'period_comparison'
    | 'map_pinpoint';
  title: string;
  instruction: string;
  items: Array<{
    id: string;
    label: string;
    matchTarget?: string;
    order?: number;
    detail?: string;
    coords?: [number, number];
  }>;
  explanation: string;
}

export interface Lesson3DHotspot {
  id: string;
  title: string;
  position: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  shortLabel: string;
  description: string;
  historicalContext: string;
  narrationText: string;
  stage?: number;
  quiz?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export type Scene3DKind =
  | 'egypt_giza'
  | 'mesopotamia_ziggurat'
  | 'greece_parthenon'
  | 'rome_colosseum'
  | 'china_great_wall'
  | 'india_sanchi'
  | 'dong_son_drum'
  | 'co_loa_citadel'
  | 'my_son_champa'
  | 'thang_long_citadel'
  | 'van_mieu_hanoi'
  | 'hue_imperial_city'
  | 'industrial_steam_factory'
  | 'bach_dang_sandtable'
  | 'chi_lang_sandtable'
  | 'ngoc_hoi_dong_da'
  | 'dien_bien_phu_sandtable'
  | 'spring_1975_sandtable'
  | 'un_asean_exhibition'
  | 'ho_chi_minh_gallery';

export interface HistoricalLayer {
  id: string;
  number: number;
  name: string;
  shortName: string;
  color: string;
  badge: string;
  legend: string;
  description: string;
  narrationText: string;
  sourceRef: string;
  /** Optional stage index when this layer becomes primary (undefined = available on all stages) */
  stageIndex?: number;
  defaultVisible?: boolean;
  focusCamera?: {
    pos: [number, number, number];
    target: [number, number, number];
  };
  quiz?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface Scene3DStage {
  id: number;
  title: string;
  yearLabel: string;
  description: string;
  cameraPos?: [number, number, number];
  cameraTarget?: [number, number, number];
  focusHotspotId?: string;
  narrationText?: string;
}

export interface Scene3DConfig {
  id: string;
  kind: Scene3DKind;
  title: string;
  subtitle: string;
  category:
    | 'van_minh_the_gioi'
    | 'van_minh_viet_nam'
    | 'cach_mang_cong_nghiep'
    | 'su_kien_sa_ban'
    | 'lich_su_hien_dai';
  grade: GradeLevel;
  lessonIds: string[];
  objective: string;
  verificationNote: string;
  verificationStatus: VerificationStatus;
  defaultCamera: { pos: [number, number, number]; target: [number, number, number] };
  stages: Scene3DStage[];
  hotspots: Lesson3DHotspot[];
  tasks: { id: string; description: string; targetHotspotId: string }[];
  layers?: HistoricalLayer[];
  historicalDistinctionNote?: string;
  sourceRef: string;
}

export interface MuseumExhibit {
  id: string;
  galleryId:
    | 'van_minh_the_gioi'
    | 'van_minh_viet_nam'
    | 'khao_co_hoc'
    | 'di_san_van_hoa'
    | 'lich_su_can_dai'
    | 'lich_su_hien_dai'
    | 'ho_chi_minh'
    | 'thanh_tuu_dat_nuoc';
  name: string;
  era: string;
  origin: string;
  material: string;
  characteristics: string;
  historicalValue: string;
  sourceRef: string;
  narration: string;
  verificationStatus: VerificationStatus;
  scene3DId?: string;
  imageUrl?: string;
  discoveryQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface LessonData {
  id: string;
  grade: GradeLevel;
  isTopicSpecial?: boolean; // Chuyên đề học tập
  themeNumber: number;
  themeTitle: string;
  lessonNumber: number;
  title: string;
  textbookRef: string; // e.g., "SGK Lịch sử 10 – Kết nối tri thức với cuộc sống"
  objectives: string[];
  learningOutcomes: string[]; // Yêu cầu cần đạt GDPT 2018
  keyKnowledge: Array<{
    heading: string;
    points: string[];
    highlight?: string;
  }>;
  keyFiguresAndEvents: Array<{ name: string; time: string; role: string }>;
  historicalSources: Array<{ title: string; quote: string; origin: string; question: string; guideAnswer: string }>;
  visualCaption: string;
  mapFocus: {
    region: 'vietnam' | 'sea' | 'asia' | 'europe' | 'world';
    center: [number, number];
    zoom: number;
    label: string;
    description: string;
  };
  timelineIds: string[];
  activity2D: Activity2DConfig;
  scene3DId: string;
  interactiveQuestions: Array<{
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  mindMap: MindMapNode;
  flashcards: FlashcardItem[];
  references: string[];
  verificationStatus: VerificationStatus;
}

export type QuestionLifecycleStatus = 'active' | 'quarantined' | 'archived' | 'trashed';

export type DuplicateGroupClass =
  | 'A_exact'
  | 'B_shuffled_options'
  | 'C_near_duplicate'
  | 'D_same_topic_diff_goal'
  | 'E_conflicting_answer';

export interface QuestionOption {
  id?: string;
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
  html?: string;
  lockPosition?: boolean;
}

export interface TrueFalseStatement {
  id?: string;
  key: 'a' | 'b' | 'c' | 'd';
  text: string;
  html?: string;
  isTrue: boolean;
  level: CognitiveLevel;
  explanation?: string;
}

export interface EssaySubItem {
  id: string;
  label: string; // e.g., "a)", "b)", "c)"
  prompt: string;
  promptHtml?: string;
  rubric: string;
  points: number;
  level: CognitiveLevel;
}

export interface QuestionMediaItem {
  id: string;
  kind: 'image' | 'map' | 'diagram' | 'table';
  url?: string;
  caption: string;
  alt?: string;
}

export interface QuestionItem {
  id: string;
  code: string;
  grade: GradeLevel;
  themeTitle: string;
  lessonId: string;
  knowledgeUnit: string;
  learningOutcome: string;
  competency: HistoryCompetency;
  level: CognitiveLevel;
  type: QuestionType;
  content: string;
  contentHtml?: string;
  sourcePassage?: string;
  sourcePassageHtml?: string;
  sourceCitation?: string;
  stimulusId?: string;
  imageCaption?: string;
  mapLabel?: string;
  mediaItems?: QuestionMediaItem[];
  options?: QuestionOption[];
  correctOption?: 'A' | 'B' | 'C' | 'D';
  correctOptionId?: string;
  statements?: TrueFalseStatement[]; // For true_false_4
  essayRubric?: string;
  essayRubricHtml?: string;
  essayItems?: EssaySubItem[];
  explanation: string;
  explanationHtml?: string;
  points: number;
  source: string;
  verificationStatus: VerificationStatus;
  lifecycleStatus?: QuestionLifecycleStatus;
  answerUnverified?: boolean;
  relatedKnowledgeGroupId?: string;
  groupId?: string; // Keeps shared-source questions together when shuffling
  lockOrder?: boolean;
  usageCount?: number;
  version?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface HistoricalStimulus {
  id: string;
  title: string;
  kind:
    | 'van_kien'
    | 'tu_lieu'
    | 'hinh_anh'
    | 'ban_do'
    | 'luoc_do'
    | 'bang_so_lieu'
    | 'dong_thoi_gian'
    | 'tranh_minh_hoa'
    | 'hien_vat';
  grade: GradeLevel;
  themeTitle: string;
  lessonId?: string;
  contentText: string;
  contentHtml?: string;
  imageUrl?: string;
  sourceAuthor: string;
  sourceTime: string;
  sourcePublication: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionVersionRecord {
  id: string;
  questionId: string;
  version: number;
  savedAt: string;
  summary: string;
  snapshot: QuestionItem;
}

export interface DeduplicationAuditRecord {
  id: string;
  primaryQuestionId: string;
  primaryCode: string;
  relatedQuestionId: string;
  relatedCode: string;
  groupClass: DuplicateGroupClass;
  similarityScore: number;
  reason: string;
  resolutionAction: string;
  verificationStatus: 'verified' | 'pending_review';
  beforePrimary?: QuestionItem;
  beforeRelated?: QuestionItem;
  afterPrimary?: QuestionItem;
  afterRelated?: QuestionItem;
  restorable: boolean;
  restored?: boolean;
  processedAt: string;
}

export interface QuestionDraftRecord {
  draftKey: string;
  questionId?: string;
  savedAt: string;
  data: Partial<QuestionItem>;
}

export interface ExamPolicy {
  id: string;
  documentName: string;
  documentNumber: string;
  issueDate: string;
  effectiveDate: string;
  applicableYear: string;
  examCategory:
    | 'thuong_xuyen'
    | 'giua_ky'
    | 'cuoi_ky'
    | 'khao_sat'
    | 'on_tap'
    | 'tot_nghiep_thpt'
    | 'tuy_chinh';
  durationMinutes: number;
  totalPoints: number;
  structureSummary: string;
  part1McqCount: number;
  part1PointEach: number;
  part2TfCount: number; // each has 4 statements with non-linear scoring
  part3EssayCount: number;
  part3Points: number;
  sourceUrlOrRef: string;
  version: string;
  note: string;
}

export interface MatrixRow {
  id: string;
  themeTitle: string;
  lessonId: string;
  knowledgeUnit: string;
  mcqNB: number;
  mcqTH: number;
  mcqVD: number;
  tfQuestionCount: number; // Number of TF questions (each 4 statements)
  tfStmtNB: number;
  tfStmtTH: number;
  tfStmtVD: number;
  essayNB: number;
  essayTH: number;
  essayVD: number;
  essayPoints: number;
  learningOutcome: string;
  competency: HistoryCompetency;
}

export interface ExamMatrix {
  id: string;
  title: string;
  grade: GradeLevel;
  semester: 'HK1' | 'HK2' | 'CA_NAM' | 'ON_THI_TN';
  policyId: string;
  durationMinutes: number;
  totalPoints: number;
  mcqPointEach: number;
  tfMaxPointEach: number;
  scoringConventionNote: string;
  rows: MatrixRow[];
  createdAt: string;
  updatedAt: string;
}

export interface ExamDocument {
  id: string;
  title: string;
  schoolName: string;
  departmentName: string;
  schoolYear: string;
  semester: string;
  grade: GradeLevel;
  policyId: string;
  matrixId?: string;
  durationMinutes: number;
  totalPoints: number;
  examCode: string;
  questions: QuestionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ShuffleVerificationRow {
  questionNumber: number;
  originalQuestionNumber: number;
  originalCode: string;
  type: QuestionType;
  originalAnswer: string;
  shuffledAnswer: string;
  stimulusIntact: boolean;
  answerIntegrityOk: boolean;
}

export interface ShuffledExamVariant {
  examCode: string;
  seed: number;
  questions: QuestionItem[];
  answerKey: Array<{
    questionNumber: number;
    originalCode: string;
    type: QuestionType;
    correctAnswer: string;
  }>;
  verificationRows?: ShuffleVerificationRow[];
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  fullName: string;
  classId: string;
  notes?: string;
}

export interface ClassroomRecord {
  id: string;
  name: string;
  grade: GradeLevel;
  schoolYear: string;
  teacherName: string;
  createdAt: string;
}

export interface AssignmentRecord {
  id: string;
  classId: string;
  examId: string;
  title: string;
  durationMinutes: number;
  dueDate: string;
  status: 'active' | 'closed';
  createdAt: string;
}

export interface SubmissionRecord {
  id: string;
  assignmentId: string;
  classId: string;
  studentId: string;
  studentName: string;
  examId: string;
  mcqAnswers: Record<string, string>;
  tfAnswers: Record<string, Record<'a' | 'b' | 'c' | 'd', boolean | null>>;
  essayAnswers: Record<string, string>;
  essayScores: Record<string, number>;
  teacherComment: string;
  autoScore: number;
  totalScore: number;
  submittedAt: string;
  graded: boolean;
}

export type AppRoute =
  | 'home'
  | 'grade-10'
  | 'grade-11'
  | 'grade-12'
  | 'topics'
  | 'review'
  | 'lesson'
  | 'explore-2d'
  | 'explore-3d'
  | 'sandtable'
  | 'atlas'
  | 'timeline'
  | 'museum'
  | 'characters'
  | 'sources'
  | 'mindmap'
  | 'flashcards'
  | 'games'
  | 'question-bank'
  | 'exam-builder'
  | 'exam-shuffle'
  | 'matrix'
  | 'specification'
  | 'graduation-prep'
  | 'grading-stats'
  | 'classroom'
  | 'guide'
  | 'offline-settings';

// ============================================================
// INTERACTIVE HISTORICAL MAP & TIMELINE (2D / 3D / SCORM)
// ============================================================

export type MapRegionScope = 'vietnam' | 'sea' | 'asia' | 'europe' | 'world';

export type HistoricalMapCategory =
  | 'event_progression'
  | 'civilizations'
  | 'trade_routes'
  | 'cultural_heritage'
  | 'state_formation'
  | 'international_relations';

export type MapLayerKey =
  | 'terrain'
  | 'rivers'
  | 'coastline'
  | 'landmarks'
  | 'zones'
  | 'heritage'
  | 'architecture'
  | 'routes'
  | 'events'
  | 'legend';

export interface HistoricalMapLandmark {
  id: string;
  codeNumber: number;
  name: string;
  coordinates: [number, number]; // [lng, lat]
  layerType: 'events' | 'heritage' | 'architecture' | 'landmarks';
  yearLabel: string;
  summary: string;
  detail: string;
  resultNote?: string;
  significanceNote?: string;
  narrationText?: string;
  imageUrl?: string;
  accentColor?: string;
}

export interface HistoricalMapRoute {
  id: string;
  label: string;
  from: [number, number];
  to: [number, number];
  via?: [number, number];
  kind: 'progression' | 'trade' | 'diplomatic' | 'cultural';
  color: string;
  dashed?: boolean;
  description: string;
}

export interface HistoricalMapZone {
  id: string;
  label: string;
  center: [number, number];
  radiusKm: number; // rendered proportionally on 2D and 3D
  color: string;
  description: string;
}

export interface HistoricalMapStage {
  id: string;
  order: number;
  yearLabel: string;
  title: string;
  summary: string;
  narrationText: string;
  focusCenter: [number, number];
  focusZoomMultiplier?: number;
  visibleLandmarkIds: string[];
  highlightLandmarkId?: string;
  activeRouteIds: string[];
  activeZoneIds: string[];
  keyTakeaway: string;
}

export interface HistoricalMapTask {
  id: string;
  title: string;
  instruction: string;
  targetLandmarkId?: string;
  targetStageId?: string;
  hint: string;
}

export type MapChallengeKind =
  | 'pinpoint_landmark'
  | 'match_landmark_event'
  | 'match_event_date'
  | 'order_stages'
  | 'analyze_source'
  | 'result_significance';

export interface HistoricalMapChallenge {
  id: string;
  kind: MapChallengeKind;
  prompt: string;
  // For pinpoint_landmark
  targetLandmarkId?: string;
  // For match_landmark_event & match_event_date
  pairs?: Array<{ id: string; landmark: string; event: string }>;
  // For order_stages
  orderedStageIds?: string[];
  // For analyze_source & result_significance
  sourceQuote?: string;
  options?: string[];
  correctOptionIndex?: number;
  explanation: string;
  points: number;
}

export interface HistoricalMapLegendItem {
  id: string;
  symbol: 'dot' | 'ring' | 'line' | 'dashed' | 'zone' | 'island';
  color: string;
  label: string;
}

export interface HistoricalMapStory {
  id: string;
  eventCode?: string;
  grade: GradeLevel;
  themeTitle: string;
  lessonId: string;
  lessonTitle: string;
  mapCategory: HistoricalMapCategory;
  mapCategoryLabel: string;
  title: string;
  subtitle: string;
  scope: MapRegionScope;
  recommendedView: '2d' | '3d';
  showVietnamIslands: boolean;
  timeRange: string;
  context: string;
  figures: string[];
  result: string;
  significance: string;
  sourceRef: string;
  historicalSourceQuote: {
    quote: string;
    author: string;
    origin: string;
  };
  historicalBoundaryNote: string;
  customBackgroundImage?: string; // Optional teacher-uploaded map/diagram image (DataURL)
  isCustomTeacherMap?: boolean;
  createdByTeacher?: string;
  updatedAt?: string;
  landmarks: HistoricalMapLandmark[];
  routes: HistoricalMapRoute[];
  zones: HistoricalMapZone[];
  stages: HistoricalMapStage[];
  legend: HistoricalMapLegendItem[];
  tasks: HistoricalMapTask[];
  challenges: HistoricalMapChallenge[];
}

export interface MapLearningProgressRecord {
  mapId: string;
  mapTitle: string;
  grade: GradeLevel;
  exploredLandmarkIds: string[];
  completedStageIds: string[];
  completedTaskIds: string[];
  challengeScore: number;
  challengeMaxScore: number;
  studySeconds: number;
  progressPercent: number;
  completed: boolean;
  lastStudiedAt: string;
}


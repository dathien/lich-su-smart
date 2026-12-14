import { useEffect, useState } from 'react';
import ExcelJS from 'exceljs';
import {
  CheckCircle2,
  ClipboardList,
  Compass,
  Download,
  GraduationCap,
  Plus,
  Send,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { db } from '../storage/db';
import { useAppStore } from '../store/useAppStore';
import { ExamGenerator, MatrixEngine, QuestionBankEngine, ScoringEngine } from '../engines/assessmentEngines';
import type {
  AssignmentRecord,
  ClassroomRecord,
  ExamDocument,
  GradeLevel,
  MapLearningProgressRecord,
  StudentRecord,
  SubmissionRecord,
} from '../types/history';

export function ClassroomPage() {
  const { navigate } = useAppStore();
  const [roleView, setRoleView] = useState<'teacher' | 'student'>('teacher');
  const [classes, setClasses] = useState<ClassroomRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>([]);
  const [exams, setExams] = useState<ExamDocument[]>([]);
  const [mapProgressList, setMapProgressList] = useState<MapLearningProgressRecord[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);

  // Forms
  const [newClass, setNewClass] = useState({ name: '', grade: 12 as GradeLevel, teacherName: 'Thầy/Cô Lịch sử' });
  const [newStudent, setNewStudent] = useState({ code: '', fullName: '' });
  const [newAssign, setNewAssign] = useState({ title: '', examId: '', dueDate: '2026-05-30', duration: 45 });

  // Student taking assignment state
  const [activeAssignment, setActiveAssignment] = useState<AssignmentRecord | null>(null);
  const [studentNameInput, setStudentNameInput] = useState('');
  const [mcqAns, setMcqAns] = useState<Record<string, string>>({});
  const [tfAns, setTfAns] = useState<Record<string, Record<'a' | 'b' | 'c' | 'd', boolean | null>>>({});
  const [essayAns, setEssayAns] = useState<Record<string, string>>({});

  const reloadAll = async () => {
    const [cls, std, asg, ex, mp] = await Promise.all([
      db.classrooms.toArray(),
      db.students.toArray(),
      db.assignments.toArray(),
      db.exams.toArray(),
      db.mapProgress.toArray(),
    ]);

    // Ensure at least one default exam exists for immediate assignment testing
    let usableExams = ex;
    if (usableExams.length === 0) {
      const bank = await QuestionBankEngine.getAllQuestions();
      const mat = MatrixEngine.createDefaultMatrix(12, 'dinh_ki');
      const { exam } = ExamGenerator.generateFromMatrix(mat, bank, {
        title: 'Bài kiểm tra định kì Lịch sử 12 (Mẫu chuẩn 7991)',
        schoolName: 'TRƯỜNG THPT',
        departmentName: 'SỞ GD&ĐT',
        schoolYear: '2025 – 2026',
        examCode: '101',
      });
      await db.exams.put(exam);
      usableExams = [exam];
    }

    setClasses(cls);
    setStudents(std);
    setAssignments(asg);
    setExams(usableExams);
    setMapProgressList(mp.sort((a, b) => b.lastStudiedAt.localeCompare(a.lastStudiedAt)));
    if (cls.length > 0 && !selectedClassId) setSelectedClassId(cls[0].id);
    if (usableExams.length > 0 && !newAssign.examId) {
      setNewAssign((p) => ({ ...p, examId: usableExams[0].id }));
    }
  };

  useEffect(() => {
    reloadAll();
  }, []);

  const handleCreateClass = async () => {
    if (!newClass.name.trim()) return;
    const rec: ClassroomRecord = {
      id: `cls-${Date.now()}`,
      name: newClass.name.trim(),
      grade: newClass.grade,
      schoolYear: '2025 – 2026',
      teacherName: newClass.teacherName.trim() || 'Giáo viên Lịch sử',
      createdAt: new Date().toISOString(),
    };
    await db.classrooms.put(rec);
    setNewClass({ name: '', grade: 12, teacherName: newClass.teacherName });
    setSelectedClassId(rec.id);
    setNotice(`Đã tạo lớp ${rec.name} (lưu cục bộ trong IndexedDB).`);
    reloadAll();
  };

  const handleAddStudent = async () => {
    if (!selectedClassId || !newStudent.fullName.trim()) return;
    const rec: StudentRecord = {
      id: `stu-${Date.now()}`,
      studentCode: newStudent.code.trim() || `HS${String(students.length + 1).padStart(3, '0')}`,
      fullName: newStudent.fullName.trim(),
      classId: selectedClassId,
    };
    await db.students.put(rec);
    setNewStudent({ code: '', fullName: '' });
    reloadAll();
  };

  const handleImportStudentsExcel = async (file: File) => {
    if (!selectedClassId) return;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0];
    if (!ws) return;
    let added = 0;
    const batch: StudentRecord[] = [];
    ws.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const code = String(row.getCell(1).value ?? '').trim();
      const name = String(row.getCell(2).value ?? '').trim();
      if (!name) return;
      batch.push({
        id: `stu-${Date.now()}-${rowNum}`,
        studentCode: code || `HS${rowNum}`,
        fullName: name,
        classId: selectedClassId,
      });
      added++;
    });
    if (batch.length > 0) {
      await db.students.bulkPut(batch);
      setNotice(`Đã nhập ${added} học sinh từ tệp Excel vào lớp đang chọn.`);
      reloadAll();
    }
  };

  const handleCreateAssignment = async () => {
    if (!selectedClassId || !newAssign.examId) return;
    const exam = exams.find((e) => e.id === newAssign.examId);
    const rec: AssignmentRecord = {
      id: `asg-${Date.now()}`,
      classId: selectedClassId,
      examId: newAssign.examId,
      title: newAssign.title.trim() || exam?.title || 'Bài kiểm tra Lịch sử',
      durationMinutes: newAssign.duration,
      dueDate: newAssign.dueDate,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    await db.assignments.put(rec);
    setNewAssign((p) => ({ ...p, title: '' }));
    setNotice(`Đã giao bài "${rec.title}" cho lớp.`);
    reloadAll();
  };

  const handleExportOfflinePackage = (asg: AssignmentRecord) => {
    const exam = exams.find((e) => e.id === asg.examId);
    if (!exam) return;
    const pkg = { type: 'HISTORY_SMART_ASSIGNMENT', assignment: asg, exam };
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GoiBaiKiemTra_${asg.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportOfflinePackage = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.type === 'HISTORY_SMART_ASSIGNMENT' && parsed.assignment && parsed.exam) {
        await db.exams.put(parsed.exam);
        await db.assignments.put(parsed.assignment);
        setNotice(`Đã nhập gói bài kiểm tra "${parsed.assignment.title}". Học sinh có thể làm bài ngay.`);
        reloadAll();
      }
    } catch {
      setNotice('Tệp gói bài không hợp lệ.');
    }
  };

  const handleSubmitStudentExam = async () => {
    if (!activeAssignment) return;
    const exam = exams.find((e) => e.id === activeAssignment.examId);
    if (!exam) return;
    const graded = ScoringEngine.gradeSubmission(exam.questions, mcqAns, tfAns);
    const hasEssay = exam.questions.some((q) => q.type === 'essay');

    const sub: SubmissionRecord = {
      id: `sub-${Date.now()}`,
      assignmentId: activeAssignment.id,
      classId: activeAssignment.classId,
      studentId: `stu-self-${Date.now()}`,
      studentName: studentNameInput.trim() || 'Học sinh tự luyện',
      examId: exam.id,
      mcqAnswers: mcqAns,
      tfAnswers: tfAns,
      essayAnswers: essayAns,
      essayScores: {},
      teacherComment: '',
      autoScore: graded.autoScore,
      totalScore: graded.autoScore,
      submittedAt: new Date().toISOString(),
      graded: !hasEssay,
    };
    await db.submissions.put(sub);
    setActiveAssignment(null);
    setMcqAns({});
    setTfAns({});
    setEssayAns({});
    setNotice(
      `Đã nộp bài thành công! Điểm trắc nghiệm tự động: ${graded.autoScore.toFixed(2)} điểm. ${
        hasEssay ? 'Phần tự luận đã chuyển sang mục Chấm điểm của Giáo viên.' : 'Kết quả đã lưu vào Bảng điểm.'
      }`,
    );
  };

  const classStudents = students.filter((s) => s.classId === selectedClassId);
  const classAssignments = assignments.filter((a) => a.classId === selectedClassId);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex-content">
          <p className="text-xs font-semibold uppercase text-[#A67C37]">
            Chế độ Lớp học Ngoại tuyến (IndexedDB trên thiết bị · Xuất/Nhập gói bài JSON)
          </p>
          <h1 className="app-heading text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Quản lý Lớp học, Giao bài & Phòng làm bài Học sinh
          </h1>
          <p className="app-paragraph text-base text-slate-600 mt-1.5">
            Không yêu cầu tài khoản hay máy chủ trả phí. Giáo viên tạo lớp, nhập danh sách Excel, giao đề và xuất gói bài offline; học sinh vào làm bài và nộp ngay.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRoleView('teacher')}
            className={`app-button px-4 py-2.5 rounded-xl text-[15px] font-semibold border flex items-center gap-1.5 ${
              roleView === 'teacher' ? 'bg-[#15294B] text-white border-[#15294B]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            Khu vực Giáo viên
          </button>
          <button
            type="button"
            onClick={() => setRoleView('student')}
            className={`app-button px-4 py-2.5 rounded-xl text-[15px] font-semibold border flex items-center gap-1.5 ${
              roleView === 'student' ? 'bg-[#A67C37] text-white border-[#A67C37]' : 'bg-[#FAF8F4] text-[#15294B] border-stone-200'
            }`}
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            Khu vực Học sinh
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {roleView === 'teacher' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Classes List & Create Class */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-bold text-[#15294B]">Tạo lớp học mới</h2>
              <input
                type="text"
                placeholder="Tên lớp (VD: 12A1)"
                value={newClass.name}
                onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newClass.grade}
                  onChange={(e) => setNewClass({ ...newClass, grade: Number(e.target.value) as GradeLevel })}
                  className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                >
                  <option value={10}>Khối 10</option>
                  <option value={11}>Khối 11</option>
                  <option value={12}>Khối 12</option>
                </select>
                <input
                  type="text"
                  placeholder="Tên giáo viên"
                  value={newClass.teacherName}
                  onChange={(e) => setNewClass({ ...newClass, teacherName: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={handleCreateClass}
                className="w-full py-2.5 rounded-xl bg-[#15294B] text-white text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Tạo lớp
              </button>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-bold uppercase text-slate-500">
                Danh sách lớp học ({classes.length})
              </p>
              {classes.length === 0 ? (
                <p className="text-sm text-slate-500 py-3">Chưa có lớp nào. Hãy tạo lớp đầu tiên ở trên.</p>
              ) : (
                classes.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedClassId(c.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
c.id === selectedClassId
? 'bg-[#15294B] text-white border-[#15294B]'
: 'bg-[#FAF8F4] text-[#15294B] border-stone-200 hover:border-[#A67C37]'
}`}
                  >
                    <p className="font-bold text-base">Lớp {c.name}</p>
                    <p className={`text-xs ${c.id === selectedClassId ? 'text-slate-200' : 'text-slate-500'}`}>
                      Khối {c.grade} · {c.teacherName}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right: Students & Assignments for selected class */}
          <div className="lg:col-span-8 space-y-6">
            {selectedClassId ? (
              <>
                {/* Student Roster */}
                <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-[#15294B]">
                      Danh sách học sinh ({classStudents.length})
                    </h2>
                    <label className="px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FAF8F4] text-xs font-semibold text-[#15294B] cursor-pointer flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#A67C37]" />
                      Nhập Excel (Cột A: Mã HS, Cột B: Họ tên)
                      <input
                        type="file"
                        accept=".xlsx"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleImportStudentsExcel(f);
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Mã HS (VD: HS01)"
                      value={newStudent.code}
                      onChange={(e) => setNewStudent({ ...newStudent, code: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-stone-300 text-sm w-36"
                    />
                    <input
                      type="text"
                      placeholder="Họ và tên học sinh"
                      value={newStudent.fullName}
                      onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-stone-300 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddStudent}
                      className="px-4 py-2 rounded-lg bg-[#15294B] text-white text-sm font-semibold"
                    >
                      Thêm HS
                    </button>
                  </div>

                  {classStudents.length > 0 && (
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl max-h-[220px] overflow-y-auto">
                      {classStudents.map((s) => (
                        <div key={s.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                          <span>
                            <strong className="text-[#A67C37] mr-2">{s.studentCode}</strong>
                            <span className="font-medium text-[#15294B]">{s.fullName}</span>
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await db.students.delete(s.id);
                              reloadAll();
                            }}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assign Exam */}
                <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                  <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-[#A67C37]" />
                    Giao bài kiểm tra cho lớp
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={newAssign.examId}
                      onChange={(e) => setNewAssign({ ...newAssign, examId: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                    >
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.title} ({ex.questions.length} câu)
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Tên đợt kiểm tra (tùy chọn)"
                      value={newAssign.title}
                      onChange={(e) => setNewAssign({ ...newAssign, title: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateAssignment}
                    className="px-5 py-2.5 rounded-xl bg-[#A67C37] text-white text-sm font-semibold flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Giao bài cho lớp ngay
                  </button>

                  {classAssignments.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      {classAssignments.map((a) => (
                        <div
                          key={a.id}
                          className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-bold text-[#15294B] text-sm">{a.title}</p>
                            <p className="text-xs text-slate-500">
                              Thời gian: {a.durationMinutes} phút · Hạn nộp: {a.dueDate}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleExportOfflinePackage(a)}
                            className="px-3.5 py-2 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-[#15294B] hover:border-[#A67C37] flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Xuất gói bài offline (.json)
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Synced Interactive Historical Map Progress */}
                <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-2">
                      <Compass className="w-5 h-5 text-[#A67C37]" />
                      Tiến độ khám phá Bản đồ lịch sử 2D/3D
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('atlas')}
                      className="px-3.5 py-1.5 rounded-lg bg-[#FAF8F4] border border-stone-200 text-sm font-semibold text-[#15294B] hover:border-[#A67C37]"
                    >
                      Mở bản đồ tương tác
                    </button>
                  </div>
                  {mapProgressList.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      Chưa có dữ liệu hoàn thành bản đồ diễn biến lịch sử. Khi học sinh khám phá địa danh và hoàn thành thử thách tại mục Atlas, kết quả sẽ tự động đồng bộ về đây.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {mapProgressList.slice(0, 6).map((mp) => (
                        <div
                          key={mp.mapId}
                          className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200 flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <div>
                            <p className="font-bold text-[#15294B]">
                              Lớp {mp.grade} · {mp.mapTitle}
                            </p>
                            <p className="text-xs text-slate-600">
                              Địa danh đã mở: {mp.exploredLandmarkIds.length} · Thử thách: {mp.challengeScore}/{mp.challengeMaxScore || 0} điểm
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              mp.completed
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-white border border-stone-200 text-[#15294B]'
                            }`}
                          >
                            {mp.progressPercent}% {mp.completed ? '· Hoàn thành' : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-slate-600">
                Hãy tạo một lớp học ở cột bên trái để thêm học sinh và giao bài kiểm tra.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* STUDENT AREA */
        <div className="space-y-6">
          {!activeAssignment ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#15294B]">Danh sách bài được giao trên thiết bị</h2>
                  <p className="text-sm text-slate-600">
                    Học sinh chọn bài giao sẵn hoặc nhập tệp gói bài offline (.json) do giáo viên gửi.
                  </p>
                </div>
                <label className="px-4 py-2 rounded-xl border border-stone-200 bg-[#FAF8F4] text-sm font-semibold text-[#15294B] cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-[#A67C37]" />
                  Nhập gói bài (.json)
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImportOfflinePackage(f);
                    }}
                  />
                </label>
              </div>

              <div className="max-w-sm">
                <label className="text-xs font-bold uppercase text-slate-500">Họ và tên học sinh làm bài</label>
                <input
                  type="text"
                  value={studentNameInput}
                  onChange={(e) => setStudentNameInput(e.target.value)}
                  placeholder="Nhập họ tên của bạn..."
                  className="w-full mt-1 px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm"
                />
              </div>

              {assignments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Hiện chưa có bài kiểm tra nào được giao. Giáo viên có thể tạo lớp & giao bài ở tab Khu vực Giáo viên.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {assignments.map((a) => (
                    <div key={a.id} className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 flex flex-col justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#A67C37]">Thời gian: {a.durationMinutes} phút</p>
                        <h3 className="text-base font-bold text-[#15294B] mt-1">{a.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveAssignment(a)}
                        className="px-4 py-2 rounded-xl bg-[#15294B] text-white text-sm font-semibold self-start"
                      >
                        Vào làm bài
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (() => {
            const exam = exams.find((e) => e.id === activeAssignment.examId);
            if (!exam) return null;
            return (
              <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#15294B]">{activeAssignment.title}</h2>
                    <p className="text-sm text-slate-600">Thí sinh: {studentNameInput || 'Học sinh'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSubmitStudentExam}
                    className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-bold text-sm"
                  >
                    Nộp bài
                  </button>
                </div>

                <div className="space-y-4">
                  {exam.questions.map((q, idx) => (
                    <div key={q.id + idx} className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
                      <p className="font-bold text-[#15294B] text-[15px]">
                        Câu {idx + 1}. {q.content}
                      </p>
                      {q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((o) => (
                            <button
                              key={o.key}
                              type="button"
                              onClick={() => setMcqAns((p) => ({ ...p, [q.id]: o.key }))}
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-sm ${
mcqAns[q.id] === o.key
? 'bg-[#15294B] text-white border-[#15294B]'
: 'bg-white text-slate-800 border-stone-200'
}`}
                            >
                              <strong>{o.key}.</strong> {o.text}
                            </button>
                          ))}
                        </div>
                      )}
                      {q.statements && (
                        <div className="space-y-2">
                          {q.statements.map((st) => (
                            <div key={st.key} className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-stone-200 text-sm">
                              <span>
                                <strong>{st.key})</strong> {st.text}
                              </span>
                              <div className="flex gap-1.5 shrink-0">
                                {([true, false] as const).map((val) => (
                                  <button
                                    key={String(val)}
                                    type="button"
                                    onClick={() =>
                                      setTfAns((p) => ({
                                        ...p,
                                        [q.id]: {
                                          a: p[q.id]?.a ?? null,
                                          b: p[q.id]?.b ?? null,
                                          c: p[q.id]?.c ?? null,
                                          d: p[q.id]?.d ?? null,
                                          [st.key]: val,
                                        },
                                      }))
                                    }
                                    className={`px-2.5 py-1 rounded text-xs font-bold border ${
tfAns[q.id]?.[st.key] === val
? 'bg-[#15294B] text-white border-[#15294B]'
: 'bg-[#FAF8F4] text-slate-700 border-stone-300'
}`}
                                  >
                                    {val ? 'Đ' : 'S'}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {q.type === 'essay' && (
                        <textarea
                          rows={4}
                          value={essayAns[q.id] ?? ''}
                          onChange={(e) => setEssayAns((p) => ({ ...p, [q.id]: e.target.value }))}
                          placeholder="Nhập bài làm tự luận..."
                          className="w-full p-3 rounded-lg border border-stone-300 text-sm bg-white"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

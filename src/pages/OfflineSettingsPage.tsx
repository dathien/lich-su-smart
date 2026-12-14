import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  RefreshCw,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { db, StorageManager, type OfflinePackRecord } from '../storage/db';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const GRADE_PACKS = [
  { id: 'pack-10', label: 'Gói học liệu Lịch sử lớp 10 (14 bài + 3 chuyên đề + 3D)', sizeKB: 1850 },
  { id: 'pack-11', label: 'Gói học liệu Lịch sử lớp 11 (13 bài + 3 chuyên đề + 3D)', sizeKB: 1920 },
  { id: 'pack-12', label: 'Gói học liệu Lịch sử lớp 12 (17 bài + 3 chuyên đề + Đề TN)', sizeKB: 2480 },
];

export function OfflineSettingsPage() {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();

  const [usage, setUsage] = useState({ usedMB: '0.00', quotaMB: '—' });
  const [packs, setPacks] = useState<OfflinePackRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);

  const refreshState = async () => {
    const [est, pk] = await Promise.all([
      StorageManager.estimateStorageUsage(),
      db.offlinePacks.toArray(),
    ]);
    setUsage(est);
    setPacks(pk);
  };

  useEffect(() => {
    refreshState();
  }, []);

  const handleSavePack = async (packId: string, label: string, sizeKB: number) => {
    const rec: OfflinePackRecord = {
      packId,
      label,
      sizeKB,
      downloadedAt: new Date().toISOString(),
    };
    await db.offlinePacks.put(rec);
    setNotice(`Đã xác nhận lưu bộ đệm ngoại tuyến cho ${label}.`);
    refreshState();
  };

  const handleBackupDownload = async () => {
    const json = await StorageManager.exportFullBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HistorySmart3D_SaoLuu_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Đã tải tệp sao lưu toàn bộ dữ liệu (.json) về thiết bị.');
  };

  const handleRestoreFile = async (file: File) => {
    const txt = await file.text();
    const res = await StorageManager.importFullBackup(txt);
    setNotice(res.message);
    refreshState();
  };

  const handleResetAll = async () => {
    await db.delete();
    await db.open();
    setConfirmResetStep(false);
    setNotice('Đã đặt lại dữ liệu cá nhân trên thiết bị. Toàn bộ học liệu SGK gốc vẫn nguyên vẹn.');
    refreshState();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex-content">
          <p className="text-xs font-semibold uppercase text-[#A67C37]">
            Ứng dụng Web tiến bộ (PWA) · Ưu tiên xử lý trên thiết bị
          </p>
          <h1 className="app-heading text-2xl sm:text-3xl font-bold text-[#15294B] mt-1">
            Cài đặt Ứng dụng Offline & Quản lý Sao lưu
          </h1>
          <p className="app-paragraph text-base text-slate-600 mt-1.5">
            Cài đặt trực tiếp trên Windows, macOS, Android, iOS; theo dõi dung lượng bộ nhớ và sao lưu/khôi phục toàn bộ dữ liệu học tập, đề thi, lớp học.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[15px] font-semibold shrink-0">
          {isOnline ? (
            <span className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-1.5 whitespace-nowrap">
              <Wifi className="w-4 h-4 shrink-0" /> Đang kết nối mạng
            </span>
          ) : (
            <span className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-1.5 whitespace-nowrap">
              <WifiOff className="w-4 h-4 shrink-0" /> Đang hoạt động Ngoại tuyến
            </span>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* PWA Install & Cross-OS Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#15294B]">Cài đặt ứng dụng lên thiết bị</h2>
          <p className="text-sm text-slate-600">
            Trạng thái:{' '}
            <strong className="text-[#15294B]">
              {isInstalled ? 'Đã cài đặt dạng ứng dụng độc lập' : 'Đang mở trên trình duyệt web'}
            </strong>{' '}
            · Thiết bị nhận diện: <strong className="uppercase">{platform}</strong>
          </p>

          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={() => install()}
              className="px-5 py-2.5 rounded-xl bg-[#15294B] text-white font-semibold text-sm flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-[#E5C57B]" />
              Cài đặt HISTORY SMART 3D ngay
            </button>
          )}

          <div className="space-y-2.5 text-sm text-slate-700 pt-1">
            <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200">
              <strong className="text-[#15294B]">Windows / macOS (Chrome, Edge):</strong> Nhấn biểu tượng Cài đặt trên thanh địa chỉ hoặc Menu ⋮ → Cài đặt HISTORY SMART 3D.
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200">
              <strong className="text-[#15294B]">macOS Safari:</strong> Thanh menu Tệp (File) → Thêm vào Dock (Add to Dock).
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200">
              <strong className="text-[#15294B]">iOS (iPhone / iPad – Safari):</strong> Nhấn nút Chia sẻ (Share) → Thêm vào Màn hình chính.
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-stone-200">
              <strong className="text-[#15294B]">Android (Chrome):</strong> Nhấn Menu ⋮ → Cài đặt ứng dụng / Thêm vào Màn hình chính.
            </div>
          </div>
        </div>

        {/* Offline Packs & Storage */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-[#A67C37]" />
              Gói dữ liệu Offline theo khối lớp
            </h2>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              Đã dùng: {usage.usedMB} MB / {usage.quotaMB} MB
            </span>
          </div>

          <div className="space-y-2.5">
            {GRADE_PACKS.map((p) => {
              const saved = packs.find((x) => x.packId === p.id);
              return (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#15294B]">{p.label}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Ước tính ~{(p.sizeKB / 1024).toFixed(1)} MB ·{' '}
                      {saved ? `Đã sẵn sàng offline (${new Date(saved.downloadedAt).toLocaleDateString('vi-VN')})` : 'Chưa ghim thủ công'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSavePack(p.id, p.label, p.sizeKB)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
saved
? 'bg-emerald-50 text-emerald-800 border-emerald-200'
: 'bg-[#15294B] text-white border-[#15294B]'
}`}
                  >
                    {saved ? 'Cập nhật lại' : 'Lưu dùng Offline'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Backup, Restore & Safe Reset */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#15294B] flex items-center gap-2">
          <Database className="w-5 h-5 text-[#A67C37]" />
          Sao lưu, Khôi phục & Đặt lại dữ liệu cá nhân
        </h2>
        <p className="text-sm text-slate-600">
          Tệp sao lưu JSON lưu giữ toàn bộ tiến độ bài học, câu hỏi giáo viên tự soạn, đề thi, ma trận, lớp học, bảng điểm, lịch sử trò chơi và flashcard SRS.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleBackupDownload}
            className="px-4 py-2.5 rounded-xl bg-[#15294B] text-white text-sm font-semibold flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#E5C57B]" />
            Xuất tệp Sao lưu toàn bộ (.json)
          </button>

          <label className="px-4 py-2.5 rounded-xl border border-stone-200 bg-[#FAF8F4] text-[#15294B] text-sm font-semibold cursor-pointer flex items-center gap-2 hover:border-[#A67C37]">
            <Upload className="w-4 h-4 text-[#A67C37]" />
            Khôi phục từ tệp Sao lưu (.json)
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleRestoreFile(f);
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-slate-700 text-sm font-semibold flex items-center gap-2 hover:bg-stone-50"
          >
            <RefreshCw className="w-4 h-4" />
            Kiểm tra cập nhật ứng dụng
          </button>

          {!confirmResetStep ? (
            <button
              type="button"
              onClick={() => setConfirmResetStep(true)}
              className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm font-semibold flex items-center gap-2 ml-auto"
            >
              <Trash2 className="w-4 h-4" />
              Đặt lại dữ liệu cá nhân
            </button>
          ) : (
            <div className="flex items-center gap-2 ml-auto bg-rose-50 border border-rose-300 px-3 py-2 rounded-xl">
              <span className="text-xs font-bold text-rose-900">Xác nhận xóa dữ liệu cá nhân?</span>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-3 py-1 rounded-lg bg-rose-700 text-white text-xs font-bold"
              >
                Xóa ngay
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetStep(false)}
                className="px-3 py-1 rounded-lg bg-white border border-stone-200 text-xs"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

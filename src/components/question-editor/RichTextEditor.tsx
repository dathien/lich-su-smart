import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle, Color, FontFamily, FontSize } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { isSafeLinkUrl, isSafeMediaUrl, sanitizeRichHtml, stripHtmlToPlainText } from '../../questions/htmlSanitizer';
import { normalizeVietnameseText } from '../../utils/vietnameseText';
import imgDongSon from '../../assets/images/museum_dong_son_drum_1795784435163.jpg';
import imgThangLong from '../../assets/images/hero_thang_long_1795784431159.jpg';
import imgMaritime from '../../assets/images/atlas_maritime_heritage_1795784435313.jpg';
import imgDienBienPhu from '../../assets/images/plate_dien_bien_phu_1795791733887.jpg';
import imgCartography from '../../assets/images/game_cover_vietnam_cartography_1795848699485.jpg';

const HISTORICAL_SYMBOLS = [
  '–', '—', '…', '“', '”', '→', '↔', '≈', '≤', '≥', '±', '×', '°',
  'I', 'II', 'III', 'IV', 'V', 'VI', 'X', 'XV', 'XVIII', 'XIX', 'XX', 'XXI',
];

const BUILTIN_HISTORY_MEDIA = [
  { label: 'Hoàng thành Thăng Long', url: imgThangLong },
  { label: 'Trống đồng Đông Sơn', url: imgDongSon },
  { label: 'Bản đồ chủ quyền Biển Đông', url: imgMaritime },
  { label: 'Lược đồ Điện Biên Phủ 1954', url: imgDienBienPhu },
  { label: 'Bản đồ lịch sử Việt Nam', url: imgCartography },
];

interface RichTextEditorProps {
  valueHtml?: string;
  valueText: string;
  onChange: (html: string, plainText: string) => void;
  placeholder?: string;
  minHeightClass?: string;
  compact?: boolean;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  valueHtml,
  valueText,
  onChange,
  placeholder = 'Nhập nội dung câu hỏi hoặc tư liệu lịch sử...',
  minHeightClass = 'min-h-[140px]',
  compact = false,
}) => {
  const [showSymbols, setShowSymbols] = useState(false);
  const [showMediaPanel, setShowMediaPanel] = useState(false);
  const [showLinkPanel, setShowLinkPanel] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [mediaNotice, setMediaNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isInternalUpdate = useRef(false);

  const initialHtml = valueHtml?.trim()
    ? sanitizeRichHtml(valueHtml)
    : valueText
      ? `<p>${valueText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')}</p>`
      : '<p></p>';

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      TextStyle,
      FontFamily,
      FontSize,
      Color,
      Highlight.configure({ multicolor: true }),
      Superscript,
      Subscript,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Image.configure({ inline: false, allowBase64: true }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
      }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class: `tiptap-editor-content ${minHeightClass} p-4 focus:outline-none text-slate-900`,
        'data-placeholder': placeholder,
      },
      transformPastedHTML(html) {
        // Strip messy MS Word mso-* classes/tags safely via DOMPurify and normalize Unicode NFC
        return normalizeVietnameseText(sanitizeRichHtml(html));
      },
    },
    onUpdate({ editor: ed }) {
      isInternalUpdate.current = true;
      const cleanHtml = normalizeVietnameseText(sanitizeRichHtml(ed.getHTML()));
      const plain = normalizeVietnameseText(stripHtmlToPlainText(cleanHtml));
      onChange(cleanHtml, plain);
    },
  });

  // Sync external updates (e.g. when loading a draft or restoring a version)
  useEffect(() => {
    if (!editor) return;
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
      return;
    }
    const target = valueHtml?.trim()
      ? sanitizeRichHtml(valueHtml)
      : valueText
        ? `<p>${valueText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>')}</p>`
        : '<p></p>';
    if (editor.getHTML() !== target) {
      editor.commands.setContent(target, { emitUpdate: false });
    }
  }, [valueHtml, valueText, editor]);

  if (!editor) return null;

  const btnClass = (active = false) =>
    `inline-flex items-center justify-center h-9 min-w-[36px] px-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
      active
        ? 'bg-[#142644] text-white'
        : 'text-slate-700 hover:bg-slate-200/80 hover:text-slate-950'
    }`;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      setMediaNotice('Chỉ hỗ trợ ảnh PNG, JPG, WEBP, GIF.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setMediaNotice('Ảnh vượt quá 3MB. Vui lòng chọn ảnh nhẹ hơn để tối ưu xuất Word.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (isSafeMediaUrl(dataUrl)) {
        editor.chain().focus().setImage({ src: dataUrl, alt: file.name }).run();
        setShowMediaPanel(false);
        setMediaNotice('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleInsertLink = () => {
    const trimmed = linkInput.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      setShowLinkPanel(false);
      return;
    }
    if (!isSafeLinkUrl(trimmed)) {
      setMediaNotice('Liên kết phải bắt đầu bằng https:// hoặc http://');
      return;
    }
    editor.chain().focus().setLink({ href: trimmed }).run();
    setLinkInput('');
    setShowLinkPanel(false);
    setMediaNotice('');
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:border-[#142644] focus-within:ring-2 focus-within:ring-[#142644]/15 transition-all">
      {/* Word-like Toolbar */}
      <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-slate-50 border-b border-slate-200">
        {!compact && (
          <>
            <select
              aria-label="Phông chữ"
              onChange={(e) => {
                if (e.target.value) editor.chain().focus().setFontFamily(e.target.value).run();
                else editor.chain().focus().unsetFontFamily().run();
              }}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800"
              defaultValue=""
            >
              <option value="">Phông mặc định (Be Vietnam Pro)</option>
              <option value='"Be Vietnam Pro", Arial, sans-serif'>Be Vietnam Pro</option>
              <option value="Arial, sans-serif">Arial</option>
              <option value="Times New Roman, serif">Times New Roman (Xuất Word)</option>
            </select>

            <select
              aria-label="Cỡ chữ"
              onChange={(e) => {
                if (e.target.value) editor.chain().focus().setFontSize(e.target.value).run();
                else editor.chain().focus().unsetFontSize().run();
              }}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800"
              defaultValue=""
            >
              <option value="">Cỡ chữ</option>
              <option value="14px">14px</option>
              <option value="16px">16px</option>
              <option value="17px">17px</option>
              <option value="18px">18px</option>
              <option value="20px">20px</option>
            </select>
            <span className="h-5 w-px bg-slate-300 mx-1" />
          </>
        )}

        <button type="button" title="In đậm (Ctrl+B)" onClick={() => editor.chain().focus().toggleBold().run()} className={btnClass(editor.isActive('bold'))}>
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" title="In nghiêng (Ctrl+I)" onClick={() => editor.chain().focus().toggleItalic().run()} className={btnClass(editor.isActive('italic'))}>
          <Italic className="w-4 h-4" />
        </button>
        <button type="button" title="Gạch chân (Ctrl+U)" onClick={() => editor.chain().focus().toggleUnderline().run()} className={btnClass(editor.isActive('underline'))}>
          <UnderlineIcon className="w-4 h-4" />
        </button>
        <button type="button" title="Gạch ngang" onClick={() => editor.chain().focus().toggleStrike().run()} className={btnClass(editor.isActive('strike'))}>
          <Strikethrough className="w-4 h-4" />
        </button>

        <span className="h-5 w-px bg-slate-300 mx-1" />

        <label title="Màu chữ" className="inline-flex items-center justify-center h-9 px-2 rounded-lg hover:bg-slate-200/80 cursor-pointer">
          <span className="text-xs font-bold text-slate-800 mr-1">A</span>
          <input
            type="color"
            aria-label="Chọn màu chữ"
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
            className="w-5 h-5 border-0 bg-transparent cursor-pointer"
            defaultValue="#142644"
          />
        </label>
        <button
          type="button"
          title="Tô nền nổi bật"
          onClick={() => editor.chain().focus().toggleHighlight({ color: '#FEF08A' }).run()}
          className={btnClass(editor.isActive('highlight'))}
        >
          <Highlighter className="w-4 h-4" />
        </button>

        <button type="button" title="Chỉ số trên" onClick={() => editor.chain().focus().toggleSuperscript().run()} className={btnClass(editor.isActive('superscript'))}>
          <SuperscriptIcon className="w-4 h-4" />
        </button>
        <button type="button" title="Chỉ số dưới" onClick={() => editor.chain().focus().toggleSubscript().run()} className={btnClass(editor.isActive('subscript'))}>
          <SubscriptIcon className="w-4 h-4" />
        </button>

        {!compact && (
          <>
            <span className="h-5 w-px bg-slate-300 mx-1" />
            <button type="button" title="Căn trái" onClick={() => editor.chain().focus().setTextAlign('left').run()} className={btnClass(editor.isActive({ textAlign: 'left' }))}>
              <AlignLeft className="w-4 h-4" />
            </button>
            <button type="button" title="Căn giữa" onClick={() => editor.chain().focus().setTextAlign('center').run()} className={btnClass(editor.isActive({ textAlign: 'center' }))}>
              <AlignCenter className="w-4 h-4" />
            </button>
            <button type="button" title="Căn phải" onClick={() => editor.chain().focus().setTextAlign('right').run()} className={btnClass(editor.isActive({ textAlign: 'right' }))}>
              <AlignRight className="w-4 h-4" />
            </button>
            <button type="button" title="Căn đều" onClick={() => editor.chain().focus().setTextAlign('justify').run()} className={btnClass(editor.isActive({ textAlign: 'justify' }))}>
              <AlignJustify className="w-4 h-4" />
            </button>

            <span className="h-5 w-px bg-slate-300 mx-1" />
            <button type="button" title="Danh sách chấm tròn" onClick={() => editor.chain().focus().toggleBulletList().run()} className={btnClass(editor.isActive('bulletList'))}>
              <List className="w-4 h-4" />
            </button>
            <button type="button" title="Danh sách đánh số" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={btnClass(editor.isActive('orderedList'))}>
              <ListOrdered className="w-4 h-4" />
            </button>
            <button type="button" title="Trích dẫn tư liệu" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={btnClass(editor.isActive('blockquote'))}>
              <Quote className="w-4 h-4" />
            </button>

            <span className="h-5 w-px bg-slate-300 mx-1" />
            <button
              type="button"
              title="Chèn bảng số liệu 3x3"
              onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
              className={btnClass(editor.isActive('table'))}
            >
              <TableIcon className="w-4 h-4" />
            </button>
            {editor.isActive('table') && (
              <>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().addRowAfter().run()}
                  className="h-8 px-2 rounded bg-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-300 cursor-pointer"
                >
                  +Hàng
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().addColumnAfter().run()}
                  className="h-8 px-2 rounded bg-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-300 cursor-pointer"
                >
                  +Cột
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().deleteTable().run()}
                  className="h-8 px-2 rounded bg-red-100 text-xs font-medium text-red-700 hover:bg-red-200 cursor-pointer"
                >
                  Xóa bảng
                </button>
              </>
            )}

            <button
              type="button"
              title="Chèn ảnh / bản đồ / lược đồ"
              onClick={() => {
                setShowMediaPanel((v) => !v);
                setShowSymbols(false);
                setShowLinkPanel(false);
              }}
              className={btnClass(showMediaPanel)}
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Chèn liên kết tham khảo"
              onClick={() => {
                setShowLinkPanel((v) => !v);
                setShowSymbols(false);
                setShowMediaPanel(false);
              }}
              className={btnClass(showLinkPanel || editor.isActive('link'))}
            >
              <Link2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Kí tự đặc biệt & số La Mã"
              onClick={() => {
                setShowSymbols((v) => !v);
                setShowMediaPanel(false);
                setShowLinkPanel(false);
              }}
              className={btnClass(showSymbols)}
            >
              <span className="font-semibold text-sm">Ω</span>
            </button>
          </>
        )}

        <span className="h-5 w-px bg-slate-300 mx-1" />
        <button type="button" title="Hoàn tác" onClick={() => editor.chain().focus().undo().run()} className={btnClass(false)}>
          <Undo2 className="w-4 h-4" />
        </button>
        <button type="button" title="Làm lại" onClick={() => editor.chain().focus().redo().run()} className={btnClass(false)}>
          <Redo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Xóa định dạng rườm rà"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={btnClass(false)}
        >
          <Eraser className="w-4 h-4" />
        </button>
      </div>

      {/* Special Historical Symbols Tray */}
      {showSymbols && (
        <div className="px-3 py-2 bg-amber-50/70 border-b border-amber-200 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-700 mr-1">Kí tự lịch sử:</span>
          {HISTORICAL_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => editor.chain().focus().insertContent(sym).run()}
              className="px-2.5 py-1 rounded bg-white border border-slate-300 text-sm font-medium text-slate-800 hover:bg-[#142644] hover:text-white cursor-pointer"
            >
              {sym}
            </button>
          ))}
        </div>
      )}

      {/* Media & Historical Map Gallery Tray */}
      {showMediaPanel && (
        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800">Chèn hình ảnh, bản đồ hoặc lược đồ tư liệu</span>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleImageUpload} className="hidden" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142644] text-white text-sm font-medium hover:bg-[#1d3761] cursor-pointer"
              >
                <Upload className="w-4 h-4" /> Tải ảnh từ máy
              </button>
              <button type="button" onClick={() => setShowMediaPanel(false)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {mediaNotice && <p className="text-xs text-red-700">{mediaNotice}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {BUILTIN_HISTORY_MEDIA.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => {
                  editor.chain().focus().setImage({ src: m.url, alt: m.label }).run();
                  setShowMediaPanel(false);
                }}
                className="group rounded-lg border border-slate-200 bg-white p-1.5 text-left hover:border-[#142644] transition-colors cursor-pointer"
              >
                <img src={m.url} alt={m.label} className="w-full h-14 object-cover rounded" />
                <div className="text-xs font-medium text-slate-700 mt-1 leading-snug break-words">{m.label}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Safe Link Tray */}
      {showLinkPanel && (
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
          <input
            type="url"
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            placeholder="https://..."
            className="flex-1 min-w-[220px] h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="h-9 px-3.5 rounded-lg bg-[#142644] text-white text-sm font-medium hover:bg-[#1e3a66] cursor-pointer"
          >
            Áp dụng liên kết
          </button>
          <button type="button" onClick={() => setShowLinkPanel(false)} className="h-9 px-3 rounded-lg border border-slate-300 text-sm text-slate-700 cursor-pointer">
            Đóng
          </button>
          {mediaNotice && <p className="w-full text-xs text-red-700">{mediaNotice}</p>}
        </div>
      )}

      {/* Editor Surface */}
      <EditorContent editor={editor} />
    </div>
  );
};

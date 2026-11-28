import type { LessonData } from '../types/history';

const BOOK_12 = 'SGK Lịch sử 12 – Bộ Kết nối tri thức với cuộc sống (NXB Giáo dục Việt Nam)';

export const GRADE_12_LESSONS_PART1: LessonData[] = [
  {
    id: 'ls12-b1',
    grade: 12,
    themeNumber: 1,
    themeTitle: 'Chủ đề 1: Thế giới trong và sau Chiến tranh lạnh',
    lessonNumber: 1,
    title: 'Bài 1: Liên hợp quốc',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được bối cảnh, quá trình hình thành, mục tiêu và nguyên tắc hoạt động cơ bản của Liên hợp quốc.',
      'Đánh giá được vai trò của Liên hợp quốc trong duy trì hòa bình, thúc đẩy phát triển và bảo đảm quyền con người; nêu đóng góp của Việt Nam từ năm 1977 đến nay.',
    ],
    learningOutcomes: [
      'Nêu được mốc 24/10/1945 (Hiến chương LHQ có hiệu lực), 4 mục tiêu và 5 nguyên tắc cơ bản của LHQ.',
      'Trình bày được dấu mốc Việt Nam gia nhập LHQ (20/9/1977) và 2 nhiệm kì Ủy viên không thường trực Hội đồng Bảo an (2008–2009, 2020–2021).',
    ],
    keyKnowledge: [
      {
        heading: '1. Sự thành lập, mục tiêu và nguyên tắc hoạt động',
        points: [
          'Hội nghị Xan Phran-xi-xcô (4–6/1945) thông qua Hiến chương LHQ; ngày 24/10/1945 Hiến chương chính thức có hiệu lực (Ngày Liên hợp quốc).',
          'Mục tiêu hàng đầu: duy trì hòa bình và an ninh quốc tế; phát triển quan hệ hữu nghị bình đẳng; hợp tác giải quyết vấn đề kinh tế, xã hội, văn hóa, nhân đạo.',
          'Nguyên tắc cốt lõi: bình đẳng chủ quyền, tôn trọng toàn vẹn lãnh thổ, không can thiệp công việc nội bộ, giải quyết tranh chấp bằng biện pháp hòa bình, chung sống hòa bình và sự nhất trí giữa 5 nước Ủy viên thường trực HĐBA (Liên Xô/Nga, Mỹ, Anh, Pháp, Trung Quốc).',
        ],
      },
      {
        heading: '2. Vai trò của LHQ và Việt Nam tại LHQ',
        points: [
          'Ngăn ngừa chiến tranh thế giới mới, hỗ trợ giải trừ thực dân hóa, thúc đẩy Mục tiêu Phát triển Bền vững (SDGs) và Tuyên ngôn Quốc tế Nhân quyền (1948).',
          'Việt Nam là thành viên thứ 149 của LHQ từ ngày 20/09/1977, tích cực cử lực lượng tham gia gìn giữ hòa bình LHQ.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Hiến chương Liên hợp quốc', time: '24/10/1945', role: 'Văn kiện nền tảng khai sinh tổ chức đa phương lớn nhất hành tinh.' },
      { name: 'Việt Nam gia nhập Liên hợp quốc', time: '20/09/1977', role: 'Khẳng định vị thế quốc tế của nước CHXHCN Việt Nam thống nhất.' },
    ],
    historicalSources: [
      {
        title: 'Điều 2 Hiến chương Liên hợp quốc (1945)',
        quote: 'Tổ chức này được xây dựng trên nguyên tắc bình đẳng chủ quyền của tất cả các nước thành viên. Tất cả các nước thành viên giải quyết các tranh chấp quốc tế bằng biện pháp hòa bình.',
        origin: 'Hiến chương Liên hợp quốc, 1945',
        question: 'Nguyên tắc giải quyết tranh chấp bằng biện pháp hòa bình có ý nghĩa gì đối với các nước đang phát triển như Việt Nam?',
        guideAnswer: 'Là cơ sở pháp lí quan trọng để bảo vệ độc lập chủ quyền và lợi ích hợp pháp bằng luật pháp quốc tế, tránh sức ép vũ lực.',
      },
    ],
    visualCaption: 'Trụ sở Liên hợp quốc (New York) và đóng góp tích cực của Việt Nam trong các sứ mệnh hòa bình.',
    mapFocus: { region: 'world', center: [-73.96, 40.75], zoom: 2, label: 'Trụ sở Liên hợp quốc (New York)', description: 'Trung tâm hợp tác đa phương của 193 quốc gia thành viên.' },
    timelineIds: ['tl-1945-un', 'tl-1977-vn-un'],
    activity2D: {
      id: 'act2d-ls12-b1',
      type: 'event_date_match',
      title: 'Cơ cấu 6 cơ quan chính của Liên hợp quốc',
      instruction: 'Ghép mỗi cơ quan với chức năng trọng tâm.',
      items: [
        { id: 'un1', label: 'Đại hội đồng', matchTarget: 'Diễn đàn chung của toàn bộ các nước thành viên, mỗi nước 1 phiếu' },
        { id: 'un2', label: 'Hội đồng Bảo an', matchTarget: 'Chịu trách nhiệm chính duy trì hòa bình và an ninh quốc tế' },
        { id: 'un3', label: 'Tòa án Quốc tế (La Hay)', matchTarget: 'Cơ quan tư pháp chính giải quyết tranh chấp pháp lí giữa các quốc gia' },
        { id: 'un4', label: 'Ban Thư kí', matchTarget: 'Cơ quan hành chính đứng đầu là Tổng Thư kí LHQ' },
      ],
      explanation: 'Hiến chương LHQ thiết kế 6 cơ quan chính nhằm cân bằng dân chủ đa phương và hiệu quả hành động.',
    },
    scene3DId: 'scene-un-asean',
    interactiveQuestions: [
      {
        id: 'iq-12-1-1',
        question: 'Việt Nam chính thức trở thành thành viên thứ 149 của Liên hợp quốc vào thời gian nào?',
        options: ['20/09/1977', '24/10/1945', '28/07/1995', '11/01/2007'],
        correctIndex: 0,
        explanation: 'Ngày 20/09/1977, cờ đỏ sao vàng chính thức tung bay tại trụ sở Liên hợp quốc ở New York.',
      },
    ],
    mindMap: { id: 'mm-12-1', label: 'Liên hợp quốc', children: [{ id: 'mm-12-1-a', label: 'Thành lập 24/10/1945, 5 nguyên tắc' }, { id: 'mm-12-1-b', label: 'Vai trò: Hòa bình, Phát triển, Nhân quyền' }, { id: 'mm-12-1-c', label: 'Việt Nam gia nhập 20/9/1977' }] },
    flashcards: [{ id: 'fc-12-1-1', category: 'nien_dai', grade: 12, lessonId: 'ls12-b1', front: '5 nước Ủy viên thường trực Hội đồng Bảo an Liên hợp quốc?', back: 'Liên Xô (nay là Liên bang Nga), Mỹ, Anh, Pháp, Trung Quốc.', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b2',
    grade: 12,
    themeNumber: 1,
    themeTitle: 'Chủ đề 1: Thế giới trong và sau Chiến tranh lạnh',
    lessonNumber: 2,
    title: 'Bài 2: Trật tự thế giới trong Chiến tranh lạnh',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được quá trình hình thành, tồn tại và sụp đổ của Trật tự thế giới hai cực I-an-ta (1945–1991).',
      'Phân tích được nguyên nhân và hệ quả sự sụp đổ của Trật tự hai cực I-an-ta.',
    ],
    learningOutcomes: [
      'Nêu được nội dung cốt lõi của Hội nghị I-an-ta (2/1945) và hai giai đoạn của Trật tự hai cực: đối đầu căng thẳng (1945–đầu 1970) và hòa hoãn, tan rã (đầu 1970–1991).',
    ],
    keyKnowledge: [
      {
        heading: '1. Hội nghị I-an-ta (2/1945) và sự xác lập Trật tự hai cực',
        points: [
          'Ba cường quốc Liên Xô, Mỹ, Anh họp tại I-an-ta (4–11/2/1945) quyết định tiêu diệt tận gốc phát xít, thành lập LHQ và phân chia phạm vi ảnh hưởng ở châu Âu, châu Á.',
          'Hình thành hai cực đối lập Liên Xô (SEV, Vác-sa-va) và Mỹ (Kế hoạch Mác-san, NATO) với tình trạng Chiến tranh lạnh kéo dài hơn 4 thập kỉ.',
        ],
      },
      {
        heading: '2. Sự sụp đổ Trật tự hai cực I-an-ta (1989 – 1991)',
        points: [
          '12/1989: Mỹ và Liên Xô tuyên bố chấm dứt Chiến tranh lạnh tại đảo Man-ta; 1991: Liên Xô tan rã chấm dứt hoàn toàn Trật tự hai cực I-an-ta.',
          'Tác động: mở ra xu thế đối thoại, hòa bình, đa cực hóa và tạo điều kiện giải quyết nhiều xung đột khu vực (như vấn đề Cam-pu-chia).',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Hội nghị I-an-ta', time: '04 – 11/02/1945', role: 'Đặt khuôn khổ cho Trật tự thế giới hai cực sau Chiến tranh thế giới thứ hai.' },
      { name: 'Cuộc gặp Man-ta', time: '12/1989', role: 'M. Goóc-ba-chốp và G. Bu-sơ tuyên bố chấm dứt Chiến tranh lạnh.' },
    ],
    historicalSources: [
      {
        title: 'Đặc điểm của Chiến tranh lạnh',
        quote: 'Chiến tranh lạnh không bùng nổ xung đột vũ trang trực tiếp giữa Mỹ và Liên Xô nhưng kéo theo chạy đua vũ trang khốc liệt và nhiều cuộc chiến tranh cục bộ (Triều Tiên, Việt Nam...).',
        origin: 'SGK Lịch sử 12 – Kết nối tri thức',
        question: 'Tại sao Mỹ và Liên Xô tuyên bố chấm dứt Chiến tranh lạnh năm 1989?',
        guideAnswer: 'Do cuộc chạy đua vũ trang tốn kém làm cả hai siêu cường suy giảm sức mạnh kinh tế, đồng thời trước sự vươn lên mạnh mẽ của Tây Âu và Nhật Bản.',
      },
    ],
    visualCaption: 'Trật tự hai cực I-an-ta (1945–1991) chi phối toàn bộ quan hệ quốc tế nửa sau thế kỉ XX.',
    mapFocus: { region: 'europe', center: [34.16, 44.49], zoom: 4, label: 'I-an-ta & Châu Âu thời Chiến tranh lạnh', description: 'Phân chia hai khối NATO và Vác-sa-va.' },
    timelineIds: ['tl-1945-un', 'tl-1991-ussr-end'],
    activity2D: {
      id: 'act2d-ls12-b2',
      type: 'event_date_match',
      title: 'Hai phe đối đầu trong Chiến tranh lạnh',
      instruction: 'Ghép tổ chức/kế hoạch với cực siêu cường đứng đầu.',
      items: [
        { id: 'cw1', label: 'Kế hoạch Mác-san (1947) & Khối NATO (1949)', matchTarget: 'Cực Mỹ – Tư bản chủ nghĩa' },
        { id: 'cw2', label: 'Hội đồng Tương trợ Kinh tế SEV (1949) & Khối Vác-sa-va (1955)', matchTarget: 'Cực Liên Xô – Xã hội chủ nghĩa' },
      ],
      explanation: 'Sự ra đời của NATO (1949) và Tổ chức Hiệp ước Vác-sa-va (1955) đánh dấu sự xác lập cục diện hai cực, hai phe.',
    },
    scene3DId: 'scene-un-asean',
    interactiveQuestions: [
      {
        id: 'iq-12-2-1',
        question: 'Sự kiện nào chính thức chấm dứt hoàn toàn sự tồn tại của Trật tự thế giới hai cực I-an-ta?',
        options: ['Sự tan rã của Liên Xô (12/1991)', 'Thành lập khối NATO (1949)', 'Hiệp ước cắt giảm vũ khí ABM (1972)', 'Hiệp định Giơ-ne-vơ (1954)'],
        correctIndex: 0,
        explanation: 'Khi Liên Xô tan rã tháng 12/1991, một cực trong trật tự hai cực không còn tồn tại.',
      },
    ],
    mindMap: { id: 'mm-12-2', label: 'Trật tự hai cực I-an-ta', children: [{ id: 'mm-12-2-a', label: 'Hình thành: Hội nghị I-an-ta (2/1945)' }, { id: 'mm-12-2-b', label: 'NATO vs Vác-sa-va → Chấm dứt (1989–1991)' }] },
    flashcards: [{ id: 'fc-12-2-1', category: 'nien_dai', grade: 12, lessonId: 'ls12-b2', front: 'Mỹ và Liên Xô tuyên bố chấm dứt Chiến tranh lạnh tại đâu, khi nào?', back: 'Đảo Man-ta, tháng 12 năm 1989.', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b3',
    grade: 12,
    themeNumber: 1,
    themeTitle: 'Chủ đề 1: Thế giới trong và sau Chiến tranh lạnh',
    lessonNumber: 3,
    title: 'Bài 3: Trật tự thế giới sau Chiến tranh lạnh',
    textbookRef: BOOK_12,
    objectives: [
      'Nêu được các xu thế phát triển chính của thế giới từ năm 1991 đến nay.',
      'Giải thích được khái niệm đa cực và phân tích xu thế đa cực trong quan hệ quốc tế đầu thế kỉ XXI.',
    ],
    learningOutcomes: [
      'Trình bày được 4 xu thế chính sau Chiến tranh lạnh: kinh tế là trọng tâm, toàn cầu hóa, đối thoại hợp tác, xu thế đa cực.',
    ],
    keyKnowledge: [
      {
        heading: 'Xu thế thế giới sau năm 1991 và xu thế đa cực',
        points: [
          'Các quốc gia lấy phát triển kinh tế làm trọng tâm, tăng cường đối thoại hợp tác và đẩy mạnh toàn cầu hóa.',
          'Xu thế đa cực: không còn một siêu cường duy nhất chi phối tuyệt đối; nhiều trung tâm quyền lực cùng tồn tại và tương tác (Mỹ, Trung Quốc, Liên minh châu Âu EU, Liên bang Nga, Nhật Bản, Ấn Độ...).',
          'Thách thức an ninh phi truyền thống: biến đổi khí hậu, dịch bệnh, an ninh mạng, xung đột cục bộ.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Xu thế đa cực thế kỉ XXI', time: 'Từ 1991 đến nay', role: 'Cục diện nhiều trung tâm quyền lực kinh tế – chính trị cùng tương tác.' },
    ],
    historicalSources: [
      {
        title: 'Xu thế toàn cầu hóa và đa cực',
        quote: 'Toàn cầu hóa mang lại cơ hội mở rộng thị trường, chuyển giao công nghệ nhưng cũng đặt ra yêu cầu giữ vững độc lập tự chủ và bản sắc dân tộc.',
        origin: 'SGK Lịch sử 12 – Kết nối tri thức',
        question: 'Việt Nam tận dụng xu thế sau Chiến tranh lạnh như thế nào?',
        guideAnswer: 'Chủ động hội nhập quốc tế sâu rộng, đa phương hóa – đa dạng hóa quan hệ đối ngoại, làm bạn và đối tác tin cậy của cộng đồng quốc tế.',
      },
    ],
    visualCaption: 'Thế giới sau Chiến tranh lạnh vận động mạnh mẽ theo xu thế hòa bình, hợp tác, toàn cầu hóa và đa cực.',
    mapFocus: { region: 'world', center: [60.0, 25.0], zoom: 2, label: 'Các trung tâm kinh tế – chính trị lớn', description: 'Mỹ, EU, Trung Quốc, Nga, Nhật Bản, Ấn Độ và ASEAN.' },
    timelineIds: ['tl-1991-ussr-end', 'tl-1995-vn-asean'],
    activity2D: {
      id: 'act2d-ls12-b3',
      type: 'cause_effect_diagram',
      title: 'Các xu thế lớn sau Chiến tranh lạnh',
      instruction: 'Ghép mỗi biểu hiện với xu thế quốc tế tương ứng.',
      items: [
        { id: 'dc1', label: 'Sự vươn lên của Trung Quốc, EU, Ấn Độ, Nhật Bản, Nga bên cạnh Mỹ', matchTarget: 'Xu thế đa cực' },
        { id: 'dc2', label: 'Hình thành WTO, các hiệp định thương mại tự do FTA, chuỗi cung ứng toàn cầu', matchTarget: 'Xu thế toàn cầu hóa kinh tế' },
        { id: 'dc3', label: 'Các nước ưu tiên tăng trưởng GDP, công nghệ cao thay cho chạy đua vũ trang', matchTarget: 'Lấy phát triển kinh tế làm trọng tâm' },
      ],
      explanation: 'Nhận diện đúng xu thế thế giới là cơ sở hoạch định đường lối đối ngoại độc lập, tự chủ của Việt Nam.',
    },
    scene3DId: 'scene-un-asean',
    interactiveQuestions: [
      {
        id: 'iq-12-3-1',
        question: 'Sau Chiến tranh lạnh, hầu hết các quốc gia trên thế giới đều điều chỉnh chiến lược phát triển theo hướng nào?',
        options: ['Lấy phát triển kinh tế làm trọng tâm', 'Tăng cường chạy đua vũ khí hạt nhân', 'Đóng cửa tự cung tự cấp', 'Khôi phục chế độ thuộc địa'],
        correctIndex: 0,
        explanation: 'Kinh tế trở thành nhân tố quyết định sức mạnh tổng hợp của mỗi quốc gia trong thời đại toàn cầu hóa.',
      },
    ],
    mindMap: { id: 'mm-12-3', label: 'Thế giới sau 1991', children: [{ id: 'mm-12-3-a', label: 'Kinh tế trọng tâm & Toàn cầu hóa' }, { id: 'mm-12-3-b', label: 'Xu thế đa cực nhiều trung tâm' }] },
    flashcards: [{ id: 'fc-12-3-1', category: 'khai_niem', grade: 12, lessonId: 'ls12-b3', front: 'Xu thế "đa cực" trong quan hệ quốc tế là gì?', back: 'Trạng thái địa – chính trị toàn cầu với nhiều trung tâm quyền lực cùng tồn tại, không một cường quốc nào áp đặt tuyệt đối.', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b4',
    grade: 12,
    themeNumber: 2,
    themeTitle: 'Chủ đề 2: ASEAN: Những chặng đường lịch sử',
    lessonNumber: 4,
    title: 'Bài 4: Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á (ASEAN)',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được bối cảnh, mục đích thành lập ASEAN (08/08/1967) và quá trình mở rộng từ ASEAN 5 lên ASEAN 10.',
      'Phân tích được các giai đoạn phát triển chính của ASEAN từ năm 1967 đến nay.',
    ],
    learningOutcomes: [
      'Nêu được 5 nước sáng lập (In-đô-nê-xi-a, Ma-lai-xi-a, Phi-líp-pin, Xin-ga-po, Thái Lan), Hiệp ước Ba-li (1976), dấu mốc Việt Nam gia nhập (28/7/1995) và Hiến chương ASEAN (2007).',
    ],
    keyKnowledge: [
      {
        heading: '1. Thành lập và quá trình mở rộng thành viên',
        points: [
          'Ngày 08/08/1967 tại Băng Cốc (Thái Lan), 5 nước (In-đô-nê-xi-a, Ma-lai-xi-a, Phi-líp-pin, Xin-ga-po, Thái Lan) kí Tuyên bố Băng Cốc thành lập ASEAN.',
          'Mở rộng: Bru-nây (1984), Việt Nam (28/07/1995), Lào và Mi-an-ma (1997), Cam-pu-chia (1999) – hoàn thành ASEAN 10; Ti-mo Lét-xtê được chấp thuận về nguyên tắc tiến tới thành viên thứ 11.',
        ],
      },
      {
        heading: '2. Các chặng đường phát triển',
        points: [
          '1967–1976: khởi đầu, kí Hiệp ước Thân thiện và Hợp tác (Hiệp ước Ba-li, 2/1976) xác lập nguyên tắc đồng thuận và không can thiệp.',
          '1976–1999: mở rộng thành ASEAN 10, thiết lập AFTA; 1999–2015: thông qua Hiến chương ASEAN (2007), thành lập Cộng đồng ASEAN (31/12/2015); 2015 đến nay: nâng tầm kết nối nội khối và vai trò trung tâm khu vực.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Tuyên bố Băng Cốc', time: '08/08/1967', role: 'Khai sinh Hiệp hội các quốc gia Đông Nam Á (ASEAN).' },
      { name: 'Việt Nam gia nhập ASEAN', time: '28/07/1995', role: 'Thành viên thứ 7, mở ra giai đoạn hòa bình và liên kết toàn khu vực.' },
    ],
    historicalSources: [
      {
        title: 'Hiệp ước Ba-li (TAC, tháng 2/1976)',
        quote: 'Tôn trọng độc lập, chủ quyền, bình đẳng, toàn vẹn lãnh thổ và bản sắc dân tộc; không can thiệp công việc nội bộ; giải quyết bất đồng bằng biện pháp hòa bình.',
        origin: 'Hội nghị Cấp cao ASEAN lần thứ nhất tại Ba-li (In-đô-nê-xi-a), 1976',
        question: 'Tại sao Hiệp ước Ba-li (1976) là bước ngoặt quan trọng của ASEAN?',
        guideAnswer: 'Xác lập bộ nguyên tắc ứng xử cơ bản giúp mở rộng hợp tác hòa bình giữa các nước ASEAN và cả các đối tác ngoài khu vực.',
      },
    ],
    visualCaption: 'Hành trình từ 5 nước sáng lập năm 1967 tới mái nhà chung Đông Nam Á đoàn kết.',
    mapFocus: { region: 'sea', center: [105.0, 10.0], zoom: 4, label: 'Khu vực các quốc gia ASEAN', description: 'Trụ sở Ban Thư kí ASEAN tại Gia-các-ta (In-đô-nê-xi-a).' },
    timelineIds: ['tl-1967-asean', 'tl-1995-vn-asean', 'tl-2015-ac'],
    activity2D: {
      id: 'act2d-ls12-b4',
      type: 'timeline_sort',
      title: 'Quá trình mở rộng từ ASEAN 5 lên ASEAN 10',
      instruction: 'Sắp xếp thứ tự gia nhập ASEAN của các nước thành viên.',
      items: [
        { id: 'as1', label: '5 nước sáng lập kí Tuyên bố Băng Cốc (1967)', order: 1 },
        { id: 'as2', label: 'Bru-nây trở thành thành viên thứ 6 (1984)', order: 2 },
        { id: 'as3', label: 'Việt Nam trở thành thành viên thứ 7 (28/07/1995)', order: 3 },
        { id: 'as4', label: 'Lào, Mi-an-ma (1997) và Cam-pu-chia (1999) hoàn thiện ASEAN 10', order: 4 },
      ],
      explanation: 'Sự kiện Việt Nam gia nhập năm 1995 mở đường cho tiến trình kết nạp toàn bộ các nước Đông Dương và Mi-an-ma.',
    },
    scene3DId: 'scene-un-asean',
    interactiveQuestions: [
      {
        id: 'iq-12-4-1',
        question: 'Việt Nam chính thức trở thành thành viên thứ 7 của ASEAN vào ngày tháng năm nào?',
        options: ['28/07/1995', '08/08/1967', '30/04/1999', '31/12/2015'],
        correctIndex: 0,
        explanation: 'Ngày 28/07/1995 tại Bru-nây, Việt Nam chính thức gia nhập ASEAN.',
      },
    ],
    mindMap: { id: 'mm-12-4', label: 'ASEAN (1967 – nay)', children: [{ id: 'mm-12-4-a', label: 'ASEAN 5 (1967) → ASEAN 10 (1999)' }, { id: 'mm-12-4-b', label: 'Hiệp ước Ba-li (1976) & Hiến chương (2007)' }] },
    flashcards: [{ id: 'fc-12-4-1', category: 'nien_dai', grade: 12, lessonId: 'ls12-b4', front: 'Hiến chương ASEAN được thông qua năm nào?', back: 'Tháng 11 năm 2007 (có hiệu lực 12/2008), tạo cơ sở pháp lí cho ASEAN.', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b5',
    grade: 12,
    themeNumber: 2,
    themeTitle: 'Chủ đề 2: ASEAN: Những chặng đường lịch sử',
    lessonNumber: 5,
    title: 'Bài 5: Cộng đồng ASEAN: Từ ý tưởng đến hiện thực',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được quá trình hình thành và ba trụ cột của Cộng đồng ASEAN (chính thức thành lập 31/12/2015).',
      'Phân tích được triển vọng và thách thức của Cộng đồng ASEAN sau năm 2015.',
    ],
    learningOutcomes: [
      'Nêu rõ chức năng của 3 trụ cột: Cộng đồng Chính trị – An ninh (APSC), Cộng đồng Kinh tế (AEC), Cộng đồng Văn hóa – Xã hội (ASCC).',
    ],
    keyKnowledge: [
      {
        heading: 'Ba trụ cột của Cộng đồng ASEAN (31/12/2015)',
        points: [
          'Cộng đồng Chính trị – An ninh (APSC): tạo môi trường hòa bình, an ninh, dựa trên luật lệ và giải quyết tranh chấp hòa bình.',
          'Cộng đồng Kinh tế (AEC): thị trường và cơ sở sản xuất chung, lưu chuyển tự do hàng hóa, dịch vụ, đầu tư và lao động có tay nghề.',
          'Cộng đồng Văn hóa – Xã hội (ASCC): hướng tới con người, nâng cao phúc lợi, bảo vệ môi trường và bản sắc chung ASEAN.',
          'Thách thức: chênh lệch trình độ phát triển giữa các nước, cạnh tranh chiến lược nước lớn, vấn đề Biển Đông và an ninh phi truyền thống.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Cộng đồng ASEAN chính thức ra đời', time: '31/12/2015', role: 'Nâng tầm hợp tác ASEAN lên cấp độ liên kết toàn diện trên 3 trụ cột.' },
    ],
    historicalSources: [
      {
        title: 'Khẩu hiệu Cộng đồng ASEAN',
        quote: 'Một tầm nhìn, một bản sắc, một cộng đồng.',
        origin: 'Hiến chương ASEAN',
        question: 'Cộng đồng Kinh tế ASEAN (AEC) mang lại cơ hội gì cho thanh niên, học sinh Việt Nam?',
        guideAnswer: 'Mở rộng cơ hội học tập, giao lưu văn hóa và thị trường việc làm chất lượng cao khắp khu vực Đông Nam Á.',
      },
    ],
    visualCaption: 'Ba trụ cột APSC – AEC – ASCC là nền tảng liên kết của Cộng đồng ASEAN.',
    mapFocus: { region: 'sea', center: [106.8, -6.2], zoom: 4, label: 'Cộng đồng ASEAN (AC)', description: 'Không gian kinh tế, chính trị và văn hóa hơn 670 triệu dân.' },
    timelineIds: ['tl-2015-ac'],
    activity2D: {
      id: 'act2d-ls12-b5',
      type: 'event_date_match',
      title: 'Ba trụ cột của Cộng đồng ASEAN',
      instruction: 'Ghép mỗi trụ cột với mục tiêu cốt lõi.',
      items: [
        { id: 'ac1', label: 'APSC (Chính trị – An ninh)', matchTarget: 'Môi trường hòa bình, ổn định, giải quyết tranh chấp hòa bình' },
        { id: 'ac2', label: 'AEC (Kinh tế)', matchTarget: 'Thị trường và không gian sản xuất chung cạnh tranh cao' },
        { id: 'ac3', label: 'ASCC (Văn hóa – Xã hội)', matchTarget: 'Lấy con người làm trung tâm, phúc lợi và bản sắc ASEAN' },
      ],
      explanation: 'Ba trụ cột gắn bó mật thiết, thúc đẩy ASEAN tự cường và phát triển bao trùm.',
    },
    scene3DId: 'scene-un-asean',
    interactiveQuestions: [
      {
        id: 'iq-12-5-1',
        question: 'Cộng đồng ASEAN chính thức được thành lập vào ngày tháng năm nào với 3 trụ cột?',
        options: ['31/12/2015', '08/08/1967', '28/07/1995', '20/11/2007'],
        correctIndex: 0,
        explanation: 'Ngày 31/12/2015, Cộng đồng ASEAN chính thức đi vào hoạt động.',
      },
    ],
    mindMap: { id: 'mm-12-5', label: 'Cộng đồng ASEAN (31/12/2015)', children: [{ id: 'mm-12-5-a', label: '3 Trụ cột: APSC, AEC, ASCC' }, { id: 'mm-12-5-b', label: 'Triển vọng & Thách thức' }] },
    flashcards: [{ id: 'fc-12-5-1', category: 'khai_niem', grade: 12, lessonId: 'ls12-b5', front: 'Ba trụ cột của Cộng đồng ASEAN gồm những gì?', back: 'Chính trị – An ninh (APSC), Kinh tế (AEC) và Văn hóa – Xã hội (ASCC).', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b6',
    grade: 12,
    themeNumber: 3,
    themeTitle: 'Chủ đề 3: Cách mạng tháng Tám năm 1945, chiến tranh giải phóng và bảo vệ Tổ quốc (1945 – nay)',
    lessonNumber: 6,
    title: 'Bài 6: Cách mạng tháng Tám năm 1945',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được bối cảnh thời cơ "ngàn năm có một" và diễn biến chính của Tổng khởi nghĩa tháng Tám năm 1945.',
      'Phân tích được nguyên nhân thắng lợi, ý nghĩa lịch sử và bài học kinh nghiệm của Cách mạng tháng Tám.',
    ],
    learningOutcomes: [
      'Nêu được mốc giải phóng 4 tỉnh sớm nhất (Bắc Giang, Hải Dương, Hà Tĩnh, Quảng Nam – 18/8), Hà Nội (19/8), Huế (23/8), Sài Gòn (25/8) và Tuyên ngôn Độc lập (02/9/1945).',
    ],
    keyKnowledge: [
      {
        heading: '1. Thời cơ và diễn biến Tổng khởi nghĩa tháng Tám 1945',
        points: [
          '15/08/1945: Nhật Bản đầu hàng Đồng minh không điều kiện; Đảng ban hành Quân lệnh số 1 (13/8), Hội nghị toàn quốc của Đảng (14–15/8) và Quốc dân Đại hội Tân Trào (16–17/8) quyết định Tổng khởi nghĩa.',
          '18/08: 4 tỉnh giành chính quyền sớm nhất (Bắc Giang, Hải Dương, Hà Tĩnh, Quảng Nam); 19/08: Hà Nội; 23/08: Huế; 25/08: Sài Gòn; 30/08: Vua Bảo Đại thoái vị.',
          '02/09/1945: Tại Quảng trường Ba Đình, Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập, khai sinh nước Việt Nam Dân chủ Cộng hòa.',
        ],
        highlight: 'Cách mạng tháng Tám thành công nhanh gọn, ít đổ máu chỉ trong vòng 15 ngày trên phạm vi cả nước.',
      },
      {
        heading: '2. Ý nghĩa lịch sử',
        points: [
          'Phá tan xiềng xích thực dân Pháp hơn 80 năm, phát xít Nhật gần 5 năm và lật đổ chế độ quân chủ chuyên chế tồn tại hàng nghìn năm.',
          'Mở ra kỉ nguyên mới của dân tộc: kỉ nguyên độc lập, tự do và nhân dân lao động làm chủ đất nước.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Quốc dân Đại hội Tân Trào', time: '16 – 17/08/1945', role: 'Tán thành Tổng khởi nghĩa, bầu Ủy ban Dân tộc giải phóng Việt Nam do Hồ Chí Minh làm Chủ tịch.' },
      { name: 'Tuyên ngôn Độc lập', time: '02/09/1945', role: 'Khai sinh nước Việt Nam Dân chủ Cộng hòa tại Quảng trường Ba Đình.' },
    ],
    historicalSources: [
      {
        title: 'Tuyên ngôn Độc lập (Chủ tịch Hồ Chí Minh, 02/09/1945)',
        quote: 'Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thật đã thành một nước tự do độc lập. Toàn thể dân tộc Việt Nam quyết đem tất cả tinh thần và lực lượng, tính mạng và của cải để giữ vững quyền tự do, độc lập ấy.',
        origin: 'Quảng trường Ba Đình, Hà Nội, 02/09/1945',
        question: 'Tuyên ngôn Độc lập khẳng định chân lí lịch sử và pháp lí nào?',
        guideAnswer: 'Khẳng định quyền tự quyết thiêng liêng của dân tộc Việt Nam trước thế giới và ý chí quyết tâm bảo vệ nền độc lập vừa giành được.',
      },
    ],
    visualCaption: 'Từ Tân Trào tới Quảng trường Ba Đình lịch sử ngày 02/09/1945.',
    mapFocus: { region: 'vietnam', center: [105.83, 21.03], zoom: 6, label: 'Tân Trào – Hà Nội – Huế – Sài Gòn', description: 'Các trung tâm bùng nổ Tổng khởi nghĩa tháng Tám năm 1945.' },
    timelineIds: ['tl-1945-cmtt'],
    activity2D: {
      id: 'act2d-ls12-b6',
      type: 'timeline_sort',
      title: 'Diễn biến 15 ngày Tổng khởi nghĩa tháng Tám 1945',
      instruction: 'Sắp xếp 4 sự kiện theo đúng ngày tháng năm 1945.',
      items: [
        { id: 'c8-1', label: 'Quốc dân Đại hội Tân Trào (16–17/08/1945)', order: 1 },
        { id: 'c8-2', label: 'Khởi nghĩa giành chính quyền thắng lợi ở Hà Nội (19/08/1945)', order: 2 },
        { id: 'c8-3', label: 'Giành chính quyền ở Huế (23/08) và Sài Gòn (25/08/1945)', order: 3 },
        { id: 'c8-4', label: 'Tuyên ngôn Độc lập tại Quảng trường Ba Đình (02/09/1945)', order: 4 },
      ],
      explanation: 'Nghệ thuật chớp thời cơ chính xác giữa lúc Nhật đầu hàng và quân Đồng minh chưa kịp vào đã làm nên thắng lợi trọn vẹn.',
    },
    scene3DId: 'scene-ho-chi-minh',
    interactiveQuestions: [
      {
        id: 'iq-12-6-1',
        question: 'Bốn tỉnh giành được chính quyền sớm nhất trong cả nước vào ngày 18/08/1945 là:',
        options: ['Bắc Giang, Hải Dương, Hà Tĩnh, Quảng Nam', 'Hà Nội, Huế, Sài Gòn, Hải Phòng', 'Cao Bằng, Lạng Sơn, Thái Nguyên, Tuyên Quang', 'Nghệ An, Thanh Hóa, Ninh Bình, Nam Định'],
        correctIndex: 0,
        explanation: 'Ngày 18/8/1945, nhân dân Bắc Giang, Hải Dương, Hà Tĩnh và Quảng Nam giành chính quyền sớm nhất.',
      },
    ],
    mindMap: { id: 'mm-12-6', label: 'Cách mạng tháng Tám 1945', children: [{ id: 'mm-12-6-a', label: 'Thời cơ: Nhật đầu hàng (15/8/1945)' }, { id: 'mm-12-6-b', label: '19/8 Hà Nội → 23/8 Huế → 25/8 Sài Gòn → 02/9 Ba Đình' }] },
    flashcards: [{ id: 'fc-12-6-1', category: 'nien_dai', grade: 12, lessonId: 'ls12-b6', front: 'Vua Bảo Đại tuyên bố thoái vị vào ngày nào?', back: 'Ngày 30/08/1945 tại Ngọ Môn (Huế).', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b7',
    grade: 12,
    themeNumber: 3,
    themeTitle: 'Chủ đề 3: Cách mạng tháng Tám năm 1945, chiến tranh giải phóng và bảo vệ Tổ quốc (1945 – nay)',
    lessonNumber: 7,
    title: 'Bài 7: Cuộc kháng chiến chống thực dân Pháp (1945 – 1954)',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được bối cảnh, đường lối kháng chiến toàn dân, toàn diện, trường kì, tự lực cánh sinh và các thắng lợi quân sự tiêu biểu (1947, 1950, 1953–1954).',
      'Phân tích được ý nghĩa lịch sử của Chiến thắng Điện Biên Phủ (07/05/1954) và Hiệp định Giơ-ne-vơ (21/07/1954).',
    ],
    learningOutcomes: [
      'Nêu được diễn biến 3 đợt tiến công tại Điện Biên Phủ (13/3 – 07/5/1954) và sự thay đổi phương châm từ "đánh nhanh, thắng nhanh" sang "đánh chắc, tiến chắc".',
    ],
    keyKnowledge: [
      {
        heading: '1. Đường lối và các chiến dịch lớn (1946 – 1953)',
        points: [
          '19/12/1946: Chủ tịch Hồ Chí Minh ra Lời kêu gọi toàn quốc kháng chiến (toàn dân, toàn diện, trường kì, tự lực cánh sinh, tranh thủ ủng hộ quốc tế).',
          'Chiến dịch Việt Bắc thu – đông 1947: làm phá sản chiến lược "đánh nhanh thắng nhanh" của Pháp.',
          'Chiến dịch Biên giới thu – đông 1950: khai thông biên giới Việt – Trung, giành quyền chủ động trên chiến trường chính Bắc Bộ.',
        ],
      },
      {
        heading: '2. Chiến thắng Điện Biên Phủ (1954) và Hiệp định Giơ-ne-vơ',
        points: [
          'Đông – Xuân 1953–1954: quân ta phân tán lực lượng cơ động Pháp, làm phá sản bước đầu Kế hoạch Na-va.',
          'Chiến dịch Điện Biên Phủ (13/3 – 07/5/1954): trải qua 3 đợt (Him Lam – Độc Lập; bao vây lấn dũi đồi A1, C1, sân bay Mường Thanh; tổng công kích bắt sống tướng Đờ Ca-xtơ-ri chiều 07/5/1954).',
          '21/07/1954: kí Hiệp định Giơ-ne-vơ công nhận độc lập, chủ quyền, thống nhất và toàn vẹn lãnh thổ 3 nước Đông Dương; miền Bắc hoàn toàn giải phóng.',
        ],
        highlight: 'Chiến thắng Điện Biên Phủ "lừng lẫy năm châu, chấn động địa cầu" giáng đòn quyết định vào chủ nghĩa thực dân cũ trên toàn thế giới.',
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Đại tướng Võ Nguyên Giáp', time: '1911 – 2013', role: 'Tổng Tư lệnh, Chỉ huy trưởng Chiến dịch Điện Biên Phủ với quyết định lịch sử chuyển sang "Đánh chắc, tiến chắc".' },
    ],
    historicalSources: [
      {
        title: 'Lời kêu gọi toàn quốc kháng chiến (19/12/1946)',
        quote: 'Chúng ta muốn hòa bình, chúng ta phải nhân nhượng. Nhưng chúng ta càng nhân nhượng, thực dân Pháp càng lấn tới... Không! Chúng ta thà hi sinh tất cả, chứ nhất định không chịu mất nước, nhất định không chịu làm nô lệ.',
        origin: 'Chủ tịch Hồ Chí Minh, 19/12/1946',
        question: 'Đoạn trích khẳng định tính chất gì của cuộc kháng chiến chống Pháp?',
        guideAnswer: 'Khẳng định tính chất chính nghĩa, tự vệ bất đắc dĩ vì hòa bình và độc lập dân tộc của nhân dân Việt Nam.',
      },
    ],
    visualCaption: 'Sa bàn lòng chảo Mường Thanh – Tập đoàn cứ điểm Điện Biên Phủ với 49 cứ điểm, 3 phân khu (Bắc, Trung tâm, Nam).',
    mapFocus: { region: 'vietnam', center: [103.02, 21.39], zoom: 8, label: 'Lòng chảo Điện Biên Phủ (Điện Biên)', description: '3 phân khu cứ điểm và tuyến giao thông hào bao vây năm 1954.' },
    timelineIds: ['tl-1946-tqkc', 'tl-1950-biengioi', 'tl-1954-dbp'],
    activity2D: {
      id: 'act2d-ls12-b7',
      type: 'timeline_sort',
      title: 'Các chiến dịch mốc son kháng chiến chống Pháp (1946 – 1954)',
      instruction: 'Sắp xếp 4 sự kiện theo trình tự thời gian.',
      items: [
        { id: 'kc1', label: 'Toàn quốc kháng chiến bùng nổ (19/12/1946)', order: 1 },
        { id: 'kc2', label: 'Chiến thắng Việt Bắc thu – đông (1947)', order: 2 },
        { id: 'kc3', label: 'Chiến thắng Biên giới thu – đông (1950)', order: 3 },
        { id: 'kc4', label: 'Chiến thắng Điện Biên Phủ (07/05/1954) & Hiệp định Giơ-ne-vơ (21/07/1954)', order: 4 },
      ],
      explanation: 'Chín năm kháng chiến trường kì đã phát triển từ thế bị động sang nắm chắc quyền chủ động và toàn thắng tại Điện Biên Phủ.',
    },
    scene3DId: 'scene-dien-bien-phu',
    interactiveQuestions: [
      {
        id: 'iq-12-7-1',
        question: 'Chiến dịch nào đã giúp quân dân Việt Nam giành được quyền chủ động trên chiến trường chính Bắc Bộ trong kháng chiến chống Pháp?',
        options: ['Chiến dịch Biên giới thu – đông 1950', 'Chiến dịch Việt Bắc thu – đông 1947', 'Chiến dịch Tây Bắc 1952', 'Chiến dịch Hòa Bình 1951–1952'],
        correctIndex: 0,
        explanation: 'Chiến thắng Biên giới thu – đông 1950 mở thông đường liên lạc quốc tế và đưa ta lên thế chủ động chiến lược.',
      },
    ],
    mindMap: { id: 'mm-12-7', label: 'Kháng chiến chống Pháp (1945–1954)', children: [{ id: 'mm-12-7-a', label: '1947 Việt Bắc → 1950 Biên giới' }, { id: 'mm-12-7-b', label: '1954 Điện Biên Phủ (56 ngày đêm) → Giơ-ne-vơ' }] },
    flashcards: [{ id: 'fc-12-7-1', category: 'nien_dai', grade: 12, lessonId: 'ls12-b7', front: 'Chiến dịch Điện Biên Phủ diễn ra trong bao nhiêu ngày đêm, từ ngày nào đến ngày nào?', back: '56 ngày đêm, từ 13/03/1954 đến 07/05/1954.', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b8',
    grade: 12,
    themeNumber: 3,
    themeTitle: 'Chủ đề 3: Cách mạng tháng Tám năm 1945, chiến tranh giải phóng và bảo vệ Tổ quốc (1945 – nay)',
    lessonNumber: 8,
    title: 'Bài 8: Cuộc kháng chiến chống Mỹ, cứu nước (1954 – 1975)',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được các giai đoạn cuộc kháng chiến chống Mỹ, cứu nước ở hai miền Nam – Bắc từ 1954 đến Đại thắng mùa Xuân 1975.',
      'Phân tích được nguyên nhân thắng lợi và ý nghĩa lịch sử của ngày giải phóng hoàn toàn miền Nam, thống nhất đất nước (30/04/1975).',
    ],
    learningOutcomes: [
      'Nêu được phong trào Đồng khởi (1959–1960), đánh bại các chiến lược chiến tranh của Mỹ (Đặc biệt, Cục bộ, Việt Nam hóa), "Điện Biên Phủ trên không" (12/1972), Hiệp định Pa-ri (27/1/1973) và Tổng tiến công Xuân 1975 (Tây Nguyên, Huế – Đà Nẵng, Chiến dịch Hồ Chí Minh).',
    ],
    keyKnowledge: [
      {
        heading: '1. Các giai đoạn chiến lược (1954 – 1973)',
        points: [
          '1954–1960: Miền Bắc xây dựng hậu phương; miền Nam đấu tranh chính trị, bùng nổ phong trào Đồng khởi (1959–1960) lập Mặt trận Dân tộc giải phóng miền Nam (20/12/1960).',
          '1961–1965: đánh bại "Chiến tranh đặc biệt" (Ấp Bắc 1963); 1965–1968: đánh bại "Chiến tranh cục bộ" (Vạn Tường, Tết Mậu Thân 1968).',
          '1969–1973: đánh bại "Việt Nam hóa chiến tranh", thắng lớn 12 ngày đêm "Điện Biên Phủ trên không" (12/1972) buộc Mỹ kí Hiệp định Pa-ri (27/01/1973) rút toàn bộ quân Mỹ.',
        ],
      },
      {
        heading: '2. Tổng tiến công và nổi dậy mùa Xuân 1975',
        points: [
          'Gồm 3 chiến dịch lớn nối tiếp: Chiến dịch Tây Nguyên (04/3 – 24/3/1975, mở màn Buôn Ma Thuột), Chiến dịch Huế – Đà Nẵng (21/3 – 29/3/1975) và Chiến dịch Hồ Chí Minh lịch sử (26/4 – 30/4/1975).',
          '11 giờ 30 phút ngày 30/04/1975: lá cờ cách mạng tung bay trên nóc Dinh Độc Lập, hoàn thành giải phóng miền Nam, thống nhất Tổ quốc.',
        ],
        highlight: 'Đại thắng mùa Xuân 1975 kết thúc 21 năm chống Mỹ cứu nước và 30 năm chiến tranh giải phóng dân tộc (1945–1975), mở ra kỉ nguyên đất nước thống nhất đi lên CNXH.',
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Hiệp định Pa-ri về Việt Nam', time: '27/01/1973', role: 'Buộc Mỹ chấm dứt chiến tranh, rút hết quân viễn chinh khỏi Việt Nam.' },
      { name: 'Chiến dịch Hồ Chí Minh', time: '26 – 30/04/1975', role: '5 cánh quân hợp vây giải phóng Sài Gòn – Gia Định, thống nhất đất nước.' },
    ],
    historicalSources: [
      {
        title: 'Mệnh lệnh thần tốc của Đại tướng Võ Nguyên Giáp (07/04/1975)',
        quote: 'Thần tốc, thần tốc hơn nữa; táo bạo, táo bạo hơn nữa. Tranh thủ từng giờ, từng phút, xốc tới mặt trận, giải phóng miền Nam. Quyết chiến và toàn thắng!',
        origin: 'Bức điện mật ngày 07/04/1975 của Bộ Tổng Tư lệnh',
        question: 'Bức điện thể hiện nghệ thuật chỉ đạo chiến lược nào trong mùa Xuân 1975?',
        guideAnswer: 'Thể hiện sự nhạy bén nắm bắt thời cơ, quyết tâm giải phóng miền Nam trước mùa mưa, giảm tối đa tổn thất cho nhân dân.',
      },
    ],
    visualCaption: 'Sa bàn 3 chiến dịch Tây Nguyên – Huế Đà Nẵng – Chiến dịch Hồ Chí Minh mùa Xuân 1975.',
    mapFocus: { region: 'vietnam', center: [106.7, 10.78], zoom: 6, label: 'Buôn Ma Thuột – Huế – Đà Nẵng – Sài Gòn', description: 'Hướng tiến công của 5 cánh quân trong Tổng tiến công Xuân 1975.' },
    timelineIds: ['tl-1960-dongkhoi', 'tl-1973-paris', 'tl-1975-304'],
    activity2D: {
      id: 'act2d-ls12-b8',
      type: 'timeline_sort',
      title: 'Ba chiến dịch quyết định mùa Xuân 1975',
      instruction: 'Sắp xếp 4 sự kiện lớn của giai đoạn 1973–1975 theo đúng trình tự.',
      items: [
        { id: 'x75-1', label: 'Kí Hiệp định Pa-ri, Mỹ rút quân (27/01/1973)', order: 1 },
        { id: 'x75-2', label: 'Chiến dịch Tây Nguyên giải phóng Buôn Ma Thuột (03/1975)', order: 2 },
        { id: 'x75-3', label: 'Chiến dịch giải phóng Huế – Đà Nẵng (21–29/03/1975)', order: 3 },
        { id: 'x75-4', label: 'Chiến dịch Hồ Chí Minh giải phóng hoàn toàn miền Nam (30/04/1975)', order: 4 },
      ],
      explanation: 'Chiến thắng Buôn Ma Thuột tạo phản ứng dây chuyền làm tan rã hệ thống phòng ngự địch, dẫn tới toàn thắng 30/04/1975.',
    },
    scene3DId: 'scene-spring-1975',
    interactiveQuestions: [
      {
        id: 'iq-12-8-1',
        question: 'Chiến dịch nào mở màn cho cuộc Tổng tiến công và nổi dậy mùa Xuân năm 1975, chuyển cuộc kháng chiến sang thế tiến công chiến lược toàn miền Nam?',
        options: ['Chiến dịch Tây Nguyên', 'Chiến dịch Huế – Đà Nẵng', 'Chiến dịch Hồ Chí Minh', 'Chiến dịch Đường 14 – Phước Long'],
        correctIndex: 0,
        explanation: 'Trận then chốt mở màn đánh chiếm Buôn Ma Thuột (10/3/1975) trong Chiến dịch Tây Nguyên đã tạo bước ngoặt quyết định.',
      },
    ],
    mindMap: { id: 'mm-12-8', label: 'Kháng chiến chống Mỹ (1954–1975)', children: [{ id: 'mm-12-8-a', label: 'Đồng khởi (1960) → Tết Mậu Thân (1968)' }, { id: 'mm-12-8-b', label: '12 ngày đêm 1972 → Hiệp định Pa-ri (1973)' }, { id: 'mm-12-8-c', label: 'Xuân 1975: Tây Nguyên → Huế – Đà Nẵng → Hồ Chí Minh' }] },
    flashcards: [{ id: 'fc-12-8-1', category: 'nien_dai', grade: 12, lessonId: 'ls12-b8', front: 'Hiệp định Pa-ri về chấm dứt chiến tranh, lập lại hòa bình ở Việt Nam kí ngày nào?', back: 'Ngày 27/01/1973.', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
  {
    id: 'ls12-b9',
    grade: 12,
    themeNumber: 3,
    themeTitle: 'Chủ đề 3: Cách mạng tháng Tám năm 1945, chiến tranh giải phóng và bảo vệ Tổ quốc (1945 – nay)',
    lessonNumber: 9,
    title: 'Bài 9: Đấu tranh bảo vệ Tổ quốc từ sau tháng 4 năm 1975 đến nay. Một số bài học lịch sử của các cuộc kháng chiến bảo vệ Tổ quốc từ năm 1945 đến nay',
    textbookRef: BOOK_12,
    objectives: [
      'Trình bày được diễn biến chính và ý nghĩa của cuộc chiến đấu bảo vệ biên giới Tây Nam (1975–1979), biên giới phía Bắc (1979–1989) và đấu tranh bảo vệ chủ quyền biển đảo.',
      'Rút ra được những bài học lịch sử xuyên suốt từ các cuộc kháng chiến bảo vệ Tổ quốc từ năm 1945 đến nay.',
    ],
    learningOutcomes: [
      'Khẳng định tính chính nghĩa của nhân dân Việt Nam trong bảo vệ toàn vẹn lãnh thổ và giúp nhân dân Cam-pu-chia thoát họa diệt chủng Pôn Pốt (07/01/1979).',
      'Nêu được 4 bài học lớn: đại đoàn kết dân tộc, kết hợp sức mạnh dân tộc với sức mạnh thời đại, nghệ thuật chiến tranh nhân dân và vai trò lãnh đạo của Đảng.',
    ],
    keyKnowledge: [
      {
        heading: '1. Bảo vệ biên giới Tây Nam, phía Bắc và chủ quyền biển đảo',
        points: [
          'Biên giới Tây Nam (1975–1979): đánh trả hành động xâm lấn biên giới của tập đoàn Pôn Pốt, đồng thời thực hiện nghĩa vụ quốc tế cao cả giúp nhân dân Cam-pu-chia giải phóng Phnôm Pênh (07/01/1979), thoát nạn diệt chủng.',
          'Biên giới phía Bắc (17/02/1979 – 1989): quân dân các tỉnh biên giới phía Bắc anh dũng chiến đấu bảo vệ từng tấc đất thiêng liêng của Tổ quốc.',
          'Biển đảo: kiên cường bảo vệ chủ quyền Hoàng Sa, Trường Sa (sự kiện Gạc Ma 14/03/1988), xây dựng nhà giàn DK1 và kiên trì đấu tranh pháp lí – ngoại giao hòa bình.',
        ],
      },
      {
        heading: '2. Bài học lịch sử từ năm 1945 đến nay',
        points: [
          'Phát huy tinh thần yêu nước và khối đại đoàn kết toàn dân tộc; kết hợp sức mạnh dân tộc với sức mạnh thời đại; xây dựng thế trận quốc phòng toàn dân gắn với đối ngoại hòa bình.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Giải phóng Phnôm Pênh', time: '07/01/1979', role: 'Quân tình nguyện Việt Nam cùng lực lượng cách mạng Cam-pu-chia đánh đổ chế độ diệt chủng Pôn Pốt.' },
      { name: 'Bảo vệ biên giới phía Bắc', time: '17/02/1979', role: 'Cuộc chiến đấu chính nghĩa bảo vệ toàn vẹn chủ quyền lãnh thổ biên giới phía Bắc.' },
    ],
    historicalSources: [
      {
        title: 'Chính sách Quốc phòng "Bốn không" của Việt Nam',
        quote: 'Không tham gia liên minh quân sự; không liên kết với nước này để chống nước kia; không cho nước ngoài đặt căn cứ quân sự; không sử dụng vũ lực hoặc đe dọa sử dụng vũ lực trong quan hệ quốc tế.',
        origin: 'Sách Trắng Quốc phòng Việt Nam (2019)',
        question: 'Chính sách "Bốn không" thể hiện nhất quán bản chất gì của quốc phòng Việt Nam?',
        guideAnswer: 'Thể hiện bản chất hòa bình, tự vệ, kiên quyết bảo vệ độc lập chủ quyền đồng thời giữ vững môi trường ổn định để phát triển đất nước.',
      },
    ],
    visualCaption: 'Bảo vệ toàn vẹn lãnh thổ biên giới đất liền và chủ quyền biển đảo là nhiệm vụ thiêng liêng thường xuyên.',
    mapFocus: { region: 'vietnam', center: [106.5, 16.0], zoom: 5, label: 'Biên giới Tây Nam – Biên giới phía Bắc – Biển Đông', description: 'Toàn vẹn chủ quyền đất liền, vùng trời và biển đảo Việt Nam.' },
    timelineIds: ['tl-1979-border'],
    activity2D: {
      id: 'act2d-ls12-b9',
      type: 'cause_effect_diagram',
      title: 'Bài học lịch sử bảo vệ Tổ quốc từ 1945 đến nay',
      instruction: 'Ghép mỗi bài học lịch sử với vận dụng thực tiễn ngày nay.',
      items: [
        { id: 'bh1', label: 'Phát huy khối đại đoàn kết toàn dân tộc', matchTarget: 'Củng cố lòng tin nhân dân, xây dựng thế trận lòng dân vững chắc' },
        { id: 'bh2', label: 'Kết hợp sức mạnh dân tộc với sức mạnh thời đại', matchTarget: 'Tự chủ kinh tế gắn với hội nhập và tuân thủ luật pháp quốc tế' },
        { id: 'bh3', label: 'Nắm chắc thời cơ, giữ vững thế chủ động chiến lược', matchTarget: 'Bảo vệ Tổ quốc từ sớm, từ xa bằng biện pháp hòa bình' },
      ],
      explanation: 'Các bài học lịch sử tiếp tục soi sáng công cuộc xây dựng và bảo vệ Tổ quốc Việt Nam hiện nay.',
    },
    scene3DId: 'scene-ho-chi-minh',
    interactiveQuestions: [
      {
        id: 'iq-12-9-1',
        question: 'Ngày 07/01/1979 gắn liền với thắng lợi lịch sử nào của quân dân Việt Nam và Cam-pu-chia?',
        options: [
          'Giải phóng thủ đô Phnôm Pênh, đánh đổ chế độ diệt chủng Pôn Pốt',
          'Kí Hiệp định Pa-ri',
          'Hoàn thành thống nhất đất nước về mặt nhà nước',
          'Việt Nam gia nhập ASEAN',
        ],
        correctIndex: 0,
        explanation: 'Chiến thắng ngày 07/01/1979 vừa bảo vệ biên giới Tây Nam Việt Nam vừa cứu nhân dân Cam-pu-chia khỏi thảm họa diệt chủng.',
      },
    ],
    mindMap: { id: 'mm-12-9', label: 'Bảo vệ Tổ quốc (1975 – nay)', children: [{ id: 'mm-12-9-a', label: 'Biên giới Tây Nam, Phía Bắc, Biển đảo' }, { id: 'mm-12-9-b', label: '4 Bài học lịch sử cốt lõi' }] },
    flashcards: [{ id: 'fc-12-9-1', category: 'nien_dai', grade: 12, lessonId: 'ls12-b9', front: 'Cuộc chiến đấu bảo vệ biên giới phía Bắc bùng nổ ngày nào?', back: 'Ngày 17/02/1979.', sourceRef: BOOK_12 }],
    references: [BOOK_12],
    verificationStatus: 'verified',
  },
];

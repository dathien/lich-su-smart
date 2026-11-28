import type { LessonData } from '../types/history';

const BOOK_10 = 'SGK Lịch sử 10 – Bộ Kết nối tri thức với cuộc sống (NXB Giáo dục Việt Nam)';
const TOPIC_10 = 'Chuyên đề học tập Lịch sử 10 – Bộ Kết nối tri thức với cuộc sống (NXB Giáo dục Việt Nam)';

export const GRADE_10_LESSONS: LessonData[] = [
  {
    id: 'ls10-b1',
    grade: 10,
    themeNumber: 1,
    themeTitle: 'Chủ đề 1: Lịch sử và sử học',
    lessonNumber: 1,
    title: 'Bài 1: Hiện thực lịch sử và lịch sử được con người nhận thức',
    textbookRef: BOOK_10,
    objectives: [
      'Phân biệt được khái niệm lịch sử với tư cách là hiện thực lịch sử và lịch sử được con người nhận thức.',
      'Giải thích được đối tượng, chức năng, nhiệm vụ và nguyên tắc cơ bản của sử học.',
      'Phân loại được các nguồn sử liệu cơ bản và bước đầu biết cách thu thập, xử lí thông tin sử học.',
    ],
    learningOutcomes: [
      'Trình bày được khái niệm lịch sử; phân biệt hiện thực lịch sử và lịch sử được con người nhận thức thông qua ví dụ cụ thể.',
      'Giải thích được khái niệm sử học, đối tượng nghiên cứu, chức năng khoa học và xã hội của sử học.',
      'Nêu được ý nghĩa của các nguyên tắc cơ bản của sử học: khách quan, trung thực, tiến bộ.',
    ],
    keyKnowledge: [
      {
        heading: '1. Lịch sử, hiện thực lịch sử và nhận thức lịch sử',
        points: [
          'Hiện thực lịch sử là toàn bộ những gì đã diễn ra trong quá khứ, tồn tại một cách khách quan, độc lập với ý muốn con người và chỉ xảy ra một lần duy nhất.',
          'Lịch sử được con người nhận thức là những hiểu biết của con người về hiện thực lịch sử, được trình bày, tái hiện dưới nhiều hình thức (sách sử, bảo tàng, phim tài liệu...).',
          'Giữa hiện thực lịch sử và nhận thức lịch sử luôn có khoảng cách do hạn chế về tư liệu, góc nhìn và phương pháp nghiên cứu; nhận thức lịch sử luôn vận động, tiệm cận dần tới chân lí khách quan.',
        ],
        highlight: 'Hiện thực lịch sử là duy nhất và khách quan; nhận thức lịch sử mang tính chủ quan và phụ thuộc vào nguồn sử liệu.',
      },
      {
        heading: '2. Sử học và các nguồn sử liệu',
        points: [
          'Sử học là khoa học nghiên cứu về quá khứ của loài người, gồm hai chức năng chính: chức năng khoa học (khôi phục hiện thực, rút ra quy luật) và chức năng xã hội (giáo dục, dự báo, phục vụ đời sống).',
          'Các nguyên tắc cốt lõi của sử học: khách quan, trung thực, nhân văn và tiến bộ.',
          'Các loại hình sử liệu: sử liệu lời nói (truyền miệng), sử liệu hiện vật (khảo cổ), sử liệu chữ viết (biên niên sử, văn bia, châu bản), sử liệu hình ảnh và âm thanh.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Hê-rô-đốt (Herodotus)', time: 'Khoảng 484 – 425 TCN', role: 'Nhà sử học Hy Lạp cổ đại, thường được gọi là "Cha đẻ của Sử học phương Tây".' },
      { name: 'Tư Mã Thiên', time: 'Khoảng 145 – 86 TCN', role: 'Tác giả bộ "Sử kí" thời Hán – đặt nền móng cho sử học chính thống Trung Hoa.' },
      { name: 'Lê Văn Hưu', time: '1230 – 1322', role: 'Tác giả "Đại Việt sử kí" (1272) – bộ quốc sử đầu tiên của Việt Nam thời Trần.' },
    ],
    historicalSources: [
      {
        title: 'Lời tựa Đại Việt sử kí toàn thư (Ngô Sĩ Liên)',
        quote: 'Sử để ghi việc, mà việc hay hoặc dở đều dùng làm gương răn cho đời sau.',
        origin: 'Đại Việt sử kí toàn thư, thế kỉ XV',
        question: 'Đoạn trích phản ánh chức năng nào của sử học?',
        guideAnswer: 'Phản ánh chức năng khoa học (ghi chép trung thực sự việc đã diễn ra) và chức năng xã hội (rút bài học kinh nghiệm, giáo dục cho thế hệ sau).',
      },
    ],
    visualCaption: 'Hệ thống tư liệu khảo cổ, văn bia và biên niên sử giúp nhà sử học khôi phục hiện thực lịch sử.',
    mapFocus: { region: 'vietnam', center: [105.85, 21.03], zoom: 6, label: 'Hoàng thành Thăng Long – Địa điểm khảo cổ tiêu biểu', description: 'Tầng văn hóa khảo cổ Hoàng thành Thăng Long minh chứng sống động cho sử liệu hiện vật.' },
    timelineIds: ['tl-1272-dvsk', 'tl-700bc-vanlang'],
    activity2D: {
      id: 'act2d-ls10-b1',
      type: 'event_date_match',
      title: 'Phân loại nguồn sử liệu lịch sử',
      instruction: 'Ghép mỗi tư liệu cụ thể ở cột trái với đúng nhóm nguồn sử liệu tương ứng.',
      items: [
        { id: 'm1', label: 'Trống đồng Ngọc Lũ', matchTarget: 'Sử liệu hiện vật' },
        { id: 'm2', label: 'Đại Việt sử kí toàn thư', matchTarget: 'Sử liệu chữ viết' },
        { id: 'm3', label: 'Truyền thuyết Thánh Gióng', matchTarget: 'Sử liệu truyền miệng' },
        { id: 'm4', label: 'Băng ghi âm Tuyên ngôn Độc lập 1945', matchTarget: 'Sử liệu âm thanh – hình ảnh' },
      ],
      explanation: 'Mỗi nguồn sử liệu có giá trị chứng cứ riêng; nhà sử học cần đối chiếu chéo nhiều nguồn để đạt độ tin cậy cao nhất.',
    },
    scene3DId: 'scene-thang-long',
    interactiveQuestions: [
      {
        id: 'iq-10-1-1',
        question: 'Điểm khác biệt cơ bản giữa hiện thực lịch sử và lịch sử được con người nhận thức là gì?',
        options: [
          'Hiện thực lịch sử tồn tại khách quan, duy nhất; nhận thức lịch sử mang tính chủ quan và có thể thay đổi theo tư liệu mới.',
          'Hiện thực lịch sử có thể thay đổi theo góc nhìn của người viết sử.',
          'Lịch sử được con người nhận thức luôn phản ánh đầy đủ 100% hiện thực lịch sử.',
          'Hiện thực lịch sử chỉ tồn tại trong sách giáo khoa.',
        ],
        correctIndex: 0,
        explanation: 'Hiện thực lịch sử đã xảy ra khách quan, không thay đổi; còn nhận thức lịch sử là sự tái hiện của con người nên phụ thuộc nguồn tư liệu và phương pháp.',
      },
      {
        id: 'iq-10-1-2',
        question: 'Nguồn sử liệu nào có giá trị trực tiếp phản ánh đời sống vật chất và kĩ thuật chế tác của cư dân cổ đại khi chưa có chữ viết?',
        options: ['Sử liệu hiện vật', 'Sử liệu điện tử', 'Sử liệu báo chí', 'Sử liệu phim ảnh'],
        correctIndex: 0,
        explanation: 'Với thời kì tiền sử và sơ sử chưa có chữ viết, hiện vật khảo cổ là chứng cứ trực tiếp và đáng tin cậy nhất.',
      },
    ],
    mindMap: {
      id: 'mm-10-1',
      label: 'Hiện thực lịch sử & Sử học',
      children: [
        { id: 'mm-10-1-a', label: 'Khái niệm', children: [{ id: 'mm-10-1-a1', label: 'Hiện thực lịch sử (Khách quan, duy nhất)' }, { id: 'mm-10-1-a2', label: 'Nhận thức lịch sử (Chủ quan, phong phú)' }] },
        { id: 'mm-10-1-b', label: 'Sử học', children: [{ id: 'mm-10-1-b1', label: 'Chức năng khoa học & xã hội' }, { id: 'mm-10-1-b2', label: 'Nguyên tắc: Khách quan, trung thực, tiến bộ' }] },
        { id: 'mm-10-1-c', label: 'Nguồn sử liệu', children: [{ id: 'mm-10-1-c1', label: 'Hiện vật, Chữ viết, Truyền miệng, Hình ảnh' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-1-1', category: 'khai_niem', grade: 10, lessonId: 'ls10-b1', front: 'Hiện thực lịch sử là gì?', back: 'Toàn bộ những gì đã diễn ra trong quá khứ, tồn tại khách quan, không phụ thuộc ý muốn con người.', sourceRef: BOOK_10 },
      { id: 'fc-10-1-2', category: 'khai_niem', grade: 10, lessonId: 'ls10-b1', front: 'Hai chức năng cơ bản của Sử học?', back: 'Chức năng khoa học (khôi phục sự kiện, rút quy luật) và chức năng xã hội (giáo dục, dự báo).', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10, 'Chương trình GDPT 2018 môn Lịch sử (Thông tư 32/2018/TT-BGDĐT).'],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b2',
    grade: 10,
    themeNumber: 1,
    themeTitle: 'Chủ đề 1: Lịch sử và sử học',
    lessonNumber: 2,
    title: 'Bài 2: Tri thức lịch sử và cuộc sống',
    textbookRef: BOOK_10,
    objectives: [
      'Nêu được vai trò, ý nghĩa của tri thức lịch sử đối với đời sống cá nhân và xã hội.',
      'Giải thích được sự cần thiết phải học tập và khám phá lịch sử suốt đời.',
      'Biết cách kết nối kiến thức lịch sử với các vấn đề thực tiễn hiện nay.',
    ],
    learningOutcomes: [
      'Giải thích được vai trò của tri thức lịch sử trong việc giữ gìn bản sắc, đúc kết kinh nghiệm và định hướng tương lai.',
      'Nêu được các phương pháp học tập, tìm hiểu lịch sử hiệu quả qua thực địa, bảo tàng, sách báo và công nghệ số.',
    ],
    keyKnowledge: [
      {
        heading: '1. Sự cần thiết học tập, khám phá lịch sử suốt đời',
        points: [
          'Tri thức lịch sử vô cùng rộng lớn và không ngừng được bổ sung nhờ những phát hiện khảo cổ, tư liệu giải mật và cách tiếp cận mới.',
          'Học tập lịch sử suốt đời giúp con người nâng cao tư duy phản biện, nhận diện thông tin sai lệch và bồi đắp năng lực công dân.',
        ],
      },
      {
        heading: '2. Thu thập, xử lí thông tin và kết nối lịch sử với hiện tại',
        points: [
          'Quy trình tìm hiểu lịch sử: Lập kế hoạch → Thu thập sử liệu → Xử lí, kiểm chứng thông tin → Trình bày và chia sẻ kết quả.',
          'Hiểu biết quá khứ là cơ sở để lý giải các vấn đề đương đại về chủ quyền, văn hóa, kinh tế và quan hệ quốc tế.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Chủ tịch Hồ Chí Minh', time: '1942', role: 'Viết "Lịch sử nước ta" với câu mở đầu: "Dân ta phải biết sử ta / Cho tường gốc tích nước nhà Việt Nam".' },
    ],
    historicalSources: [
      {
        title: 'Lịch sử nước ta (Hồ Chí Minh, 1942)',
        quote: 'Dân ta phải biết sử ta, cho tường gốc tích nước nhà Việt Nam.',
        origin: 'Việt Minh xuất bản năm 1942 tại Cao Bằng',
        question: 'Lời căn dặn nhấn mạnh ý nghĩa nào của việc học lịch sử?',
        guideAnswer: 'Khẳng định học lịch sử giúp mỗi công dân hiểu cội nguồn dân tộc, từ đó hun đúc lòng yêu nước và trách nhiệm bảo vệ Tổ quốc.',
      },
    ],
    visualCaption: 'Học tập lịch sử gắn liền với bảo tàng, di tích và không gian số 3D.',
    mapFocus: { region: 'vietnam', center: [106.1, 22.66], zoom: 7, label: 'Pác Bó (Cao Bằng)', description: 'Nơi Chủ tịch Hồ Chí Minh biên soạn tác phẩm "Lịch sử nước ta" năm 1942.' },
    timelineIds: ['tl-1945-cmtt'],
    activity2D: {
      id: 'act2d-ls10-b2',
      type: 'timeline_sort',
      title: 'Sắp xếp quy trình tìm hiểu một sự kiện lịch sử',
      instruction: 'Sắp xếp 4 bước nghiên cứu và tìm hiểu lịch sử theo trình tự khoa học.',
      items: [
        { id: 's1', label: 'Xác định đề tài và lập kế hoạch tìm hiểu', order: 1 },
        { id: 's2', label: 'Thu thập sử liệu từ sách, bảo tàng, thực địa', order: 2 },
        { id: 's3', label: 'Phân loại, kiểm chứng và xử lí thông tin', order: 3 },
        { id: 's4', label: 'Trình bày kết quả, rút ra bài học liên hệ hiện tại', order: 4 },
      ],
      explanation: 'Một quy trình sử học chuẩn luôn đi từ xác định mục tiêu, thu thập tư liệu, phê phán/kiểm chứng rồi mới kết luận.',
    },
    scene3DId: 'scene-van-mieu',
    interactiveQuestions: [
      {
        id: 'iq-10-2-1',
        question: 'Vì sao con người cần học tập và khám phá lịch sử suốt đời?',
        options: [
          'Kho tàng tri thức lịch sử rộng lớn, luôn có phát hiện mới và giúp định hướng hành động trong hiện tại, tương lai.',
          'Vì lịch sử chỉ cần học thuộc lòng các năm tháng.',
          'Vì chỉ có nhà khảo cổ mới cần tìm hiểu quá khứ.',
          'Vì các sự kiện quá khứ không liên quan đến đời sống hiện nay.',
        ],
        correctIndex: 0,
        explanation: 'Tri thức lịch sử luôn mở rộng nhờ các phát hiện mới và giúp giải quyết nhiều bài toán văn hóa, xã hội hiện đại.',
      },
    ],
    mindMap: {
      id: 'mm-10-2',
      label: 'Tri thức lịch sử & Cuộc sống',
      children: [
        { id: 'mm-10-2-a', label: 'Vai trò', children: [{ id: 'mm-10-2-a1', label: 'Hiểu cội nguồn, giữ bản sắc' }, { id: 'mm-10-2-a2', label: 'Đúc kết kinh nghiệm, dự báo' }] },
        { id: 'mm-10-2-b', label: 'Học tập suốt đời', children: [{ id: 'mm-10-2-b1', label: 'Thực địa di tích, bảo tàng, học liệu số' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-2-1', category: 'y_nghia', grade: 10, lessonId: 'ls10-b2', front: 'Tác phẩm "Lịch sử nước ta" được viết năm nào?', back: 'Năm 1942 bởi Nguyễn Ái Quốc (Chủ tịch Hồ Chí Minh).', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b3',
    grade: 10,
    themeNumber: 2,
    themeTitle: 'Chủ đề 2: Vai trò của sử học',
    lessonNumber: 3,
    title: 'Bài 3: Sử học với công tác bảo tồn và phát huy giá trị di sản văn hóa, di sản thiên nhiên và phát triển du lịch',
    textbookRef: BOOK_10,
    objectives: [
      'Trình bày được mối quan hệ giữa sử học với công tác bảo tồn và phát huy giá trị di sản văn hóa, di sản thiên nhiên.',
      'Phân tích được tác động qua lại giữa du lịch với bảo tồn di sản và vai trò của sử học trong phát triển du lịch bền vững.',
    ],
    learningOutcomes: [
      'Nêu được vai trò của sử học trong việc xác định giá trị, lập hồ sơ xếp hạng và đề xuất giải pháp bảo tồn di sản.',
      'Phân tích được mối quan hệ tương hỗ giữa di sản văn hóa – thiên nhiên và phát triển kinh tế du lịch.',
    ],
    keyKnowledge: [
      {
        heading: '1. Sử học với công tác bảo tồn và phát huy giá trị di sản',
        points: [
          'Sử học cung cấp cơ sở khoa học để xác định niên đại, nguồn gốc, giá trị lịch sử – văn hóa của di sản, phục vụ lập hồ sơ công nhận cấp quốc gia và UNESCO.',
          'Các hình thức bảo tồn: bảo tồn nguyên trạng, trùng tu có căn cứ khoa học, số hóa 3D và giáo dục di sản trong nhà trường.',
        ],
      },
      {
        heading: '2. Sử học với sự phát triển du lịch',
        points: [
          'Di sản văn hóa và thiên nhiên là tài nguyên cốt lõi của du lịch văn hóa – lịch sử.',
          'Du lịch mang lại nguồn lực tài chính tái đầu tư cho bảo tồn di sản; ngược lại, bảo tồn tốt di sản giúp du lịch phát triển bền vững.',
          'Sử học cung cấp tri thức chính xác cho thuyết minh viên, xây dựng tuyến điểm và quảng bá hình ảnh đất nước.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Quần thể di tích Cố đô Huế', time: '1993', role: 'Di sản văn hóa thế giới đầu tiên của Việt Nam được UNESCO ghi danh.' },
      { name: 'Hoàng thành Thăng Long', time: '2010', role: 'Được UNESCO công nhận Di sản văn hóa thế giới nhân dịp kỉ niệm 1000 năm Thăng Long – Hà Nội.' },
      { name: 'Quần thể danh thắng Tràng An', time: '2014', role: 'Di sản văn hóa và thiên nhiên thế giới (di sản hỗn hợp) đầu tiên ở Đông Nam Á.' },
    ],
    historicalSources: [
      {
        title: 'Luật Di sản văn hóa Việt Nam',
        quote: 'Di sản văn hóa Việt Nam là tài sản quý giá của cộng đồng các dân tộc Việt Nam và là một bộ phận của di sản văn hóa nhân loại.',
        origin: 'Quốc hội nước CHXHCN Việt Nam ban hành (2001, sửa đổi 2009, 2024)',
        question: 'Tại sao bảo tồn di sản không chỉ là nhiệm vụ của riêng ngành văn hóa?',
        guideAnswer: 'Vì di sản thuộc về toàn cộng đồng, đòi hỏi sự chung tay của sử học, chính quyền, doanh nghiệp du lịch và thế hệ trẻ.',
      },
    ],
    visualCaption: 'Cố đô Huế, Hoàng thành Thăng Long và Phố cổ Hội An là những di sản tiêu biểu gắn kết bảo tồn với du lịch.',
    mapFocus: { region: 'vietnam', center: [107.58, 16.47], zoom: 6, label: 'Quần thể Di tích Cố đô Huế', description: 'Di sản văn hóa thế giới được UNESCO công nhận năm 1993.' },
    timelineIds: ['tl-1993-hue', 'tl-2010-thanglong'],
    activity2D: {
      id: 'act2d-ls10-b3',
      type: 'event_date_match',
      title: 'Ghép di sản Việt Nam với loại hình UNESCO',
      instruction: 'Nối tên di sản với phân loại chính xác theo UNESCO.',
      items: [
        { id: 'd1', label: 'Quần thể di tích Cố đô Huế', matchTarget: 'Di sản văn hóa vật thể' },
        { id: 'd2', label: 'Nhã nhạc cung đình Huế', matchTarget: 'Di sản văn hóa phi vật thể' },
        { id: 'd3', label: 'Vịnh Hạ Long – Quần đảo Cát Bà', matchTarget: 'Di sản thiên nhiên thế giới' },
        { id: 'd4', label: 'Quần thể danh thắng Tràng An', matchTarget: 'Di sản hỗn hợp (Văn hóa & Thiên nhiên)' },
      ],
      explanation: 'Việt Nam sở hữu hệ thống di sản phong phú ở cả 4 nhóm: vật thể, phi vật thể, thiên nhiên và hỗn hợp.',
    },
    scene3DId: 'scene-hue',
    interactiveQuestions: [
      {
        id: 'iq-10-3-1',
        question: 'Di sản nào của Việt Nam là di sản hỗn hợp (vừa văn hóa vừa thiên nhiên) đầu tiên của Đông Nam Á được UNESCO ghi danh năm 2014?',
        options: ['Quần thể danh thắng Tràng An', 'Vịnh Hạ Long', 'Phố cổ Hội An', 'Thành nhà Hồ'],
        correctIndex: 0,
        explanation: 'Quần thể danh thắng Tràng An (Ninh Bình) được UNESCO công nhận năm 2014 theo cả tiêu chí văn hóa và thiên nhiên.',
      },
    ],
    mindMap: {
      id: 'mm-10-3',
      label: 'Sử học – Di sản – Du lịch',
      children: [
        { id: 'mm-10-3-a', label: 'Sử học với Di sản', children: [{ id: 'mm-10-3-a1', label: 'Xác định giá trị & lập hồ sơ' }, { id: 'mm-10-3-a2', label: 'Đề xuất giải pháp bảo tồn' }] },
        { id: 'mm-10-3-b', label: 'Du lịch & Bảo tồn', children: [{ id: 'mm-10-3-b1', label: 'Tạo nguồn lực tái đầu tư' }, { id: 'mm-10-3-b2', label: 'Quảng bá văn hóa bền vững' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-3-1', category: 'dia_danh', grade: 10, lessonId: 'ls10-b3', front: 'Di sản văn hóa thế giới đầu tiên của Việt Nam được UNESCO công nhận năm 1993?', back: 'Quần thể di tích Cố đô Huế.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10, 'Hồ sơ Di sản Thế giới UNESCO tại Việt Nam.'],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b4',
    grade: 10,
    themeNumber: 3,
    themeTitle: 'Chủ đề 3: Một số nền văn minh thế giới thời kì cổ – trung đại',
    lessonNumber: 4,
    title: 'Bài 4: Khái niệm văn minh. Một số nền văn minh phương Đông thời kì cổ – trung đại',
    textbookRef: BOOK_10,
    objectives: [
      'Giải thích được khái niệm văn minh và phân biệt với văn hóa.',
      'Trình bày được cơ sở hình thành và những thành tựu tiêu biểu của văn minh Ai Cập, Ấn Độ và Trung Hoa thời cổ – trung đại.',
      'Đánh giá được ý nghĩa và đóng góp của văn minh phương Đông đối với nhân loại.',
    ],
    learningOutcomes: [
      'Nêu được điều kiện tự nhiên (lưu vực các dòng sông lớn: Nin, Ấn – Hằng, Hoàng Hà – Trường Giang) và thành tựu tiêu biểu về chữ viết, toán học, kiến trúc, tôn giáo, kĩ thuật.',
      'Liên hệ ảnh hưởng của văn minh Ấn Độ và Trung Hoa tới văn minh khu vực Đông Nam Á và Việt Nam.',
    ],
    keyKnowledge: [
      {
        heading: '1. Khái niệm văn minh và văn hóa',
        points: [
          'Văn hóa là tổng thể giá trị vật chất và tinh thần con người sáng tạo từ khi xuất hiện đến nay; văn minh là trạng thái phát triển cao của văn hóa gắn với sự ra đời của nhà nước, đô thị và chữ viết.',
        ],
      },
      {
        heading: '2. Văn minh Ai Cập cổ đại',
        points: [
          'Hình thành trên lưu vực sông Nin từ khoảng thiên niên kỉ IV TCN.',
          'Thành tựu: chữ tượng hình viết trên giấy pa-pi-rút; lịch dương 365 ngày; hình học, số pi ≈ 3,16; kĩ thuật ướp xác; Kim tự tháp Gi-za và tượng Nhân sư.',
        ],
      },
      {
        heading: '3. Văn minh Ấn Độ cổ – trung đại',
        points: [
          'Hình thành trên lưu vực sông Ấn và sông Hằng.',
          'Thành tựu: chữ Phạn (Sanskrit); hệ chữ số 10 chữ số (đặc biệt phát minh số 0); hai sử thi Ma-ha-bha-ra-ta và Ra-ma-y-a-na; Phật giáo, Hin-đu giáo; kiến trúc chùa hang A-gian-ta, tháp San-chi, đền Khai-giu-ra-hô.',
        ],
      },
      {
        heading: '4. Văn minh Trung Hoa cổ – trung đại',
        points: [
          'Hình thành trên lưu vực Hoàng Hà và Trường Giang.',
          'Thành tựu: chữ giáp cốt → chữ Hán; Tứ đại phát minh (giấy, kĩ thuật in, la bàn, thuốc súng); Nho giáo, Đạo giáo; Sử kí Tư Mã Thiên, thơ Đường, tiểu thuyết Minh – Thanh; Vạn Lý Trường Thành, Tử Cấm Thành.',
        ],
        highlight: 'Bốn phát minh kĩ thuật lớn của Trung Hoa (giấy, in, la bàn, thuốc súng) đã thúc đẩy mạnh mẽ tiến trình văn minh thế giới.',
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Thái Luân', time: 'Năm 105 (Đông Hán)', role: 'Cải tiến quy trình làm giấy từ vỏ cây, lưới cũ – đặt nền móng công nghiệp giấy.' },
      { name: 'Tất Thăng', time: 'Thế kỉ XI (nhà Tống)', role: 'Phát minh kĩ thuật in chữ rời bằng đất sét nung.' },
      { name: 'Khổng Tử', time: '551 – 479 TCN', role: 'Người sáng lập học thuyết Nho giáo.' },
      { name: 'Thích Ca Mâu Ni', time: 'Khoảng thế kỉ VI – V TCN', role: 'Người sáng lập Phật giáo tại Ấn Độ cổ đại.' },
    ],
    historicalSources: [
      {
        title: 'Nhận định của Hê-rô-đốt về Ai Cập',
        quote: 'Ai Cập là tặng phẩm của sông Nin.',
        origin: 'Hê-rô-đốt, Lịch sử (Histories), thế kỉ V TCN',
        question: 'Vì sao Hê-rô-đốt khẳng định sông Nin có vai trò quyết định sự hình thành văn minh Ai Cập?',
        guideAnswer: 'Sông Nin mang lại phù sa màu mỡ, nguồn nước tưới tiêu nông nghiệp giữa vùng sa mạc và tuyến giao thông huyết mạch kết nối Thượng – Hạ Ai Cập.',
      },
    ],
    visualCaption: 'Kim tự tháp Gi-za, Tháp San-chi và Vạn Lý Trường Thành tiêu biểu cho đỉnh cao kiến trúc phương Đông.',
    mapFocus: { region: 'asia', center: [78.0, 26.0], zoom: 3, label: 'Các trung tâm văn minh phương Đông', description: 'Lưu vực sông Nin, Lưỡng Hà, Ấn – Hằng và Hoàng Hà – Trường Giang.' },
    timelineIds: ['tl-2560bc-giza', 'tl-221bc-china'],
    activity2D: {
      id: 'act2d-ls10-b4',
      type: 'event_date_match',
      title: 'Ghép thành tựu với nền văn minh phương Đông',
      instruction: 'Ghép đúng thành tựu nổi bật với nền văn minh tương ứng.',
      items: [
        { id: 'e1', label: 'Chữ tượng hình trên giấy pa-pi-rút, Kim tự tháp Gi-za', matchTarget: 'Ai Cập cổ đại' },
        { id: 'e2', label: 'Phát minh chữ số 0, sử thi Ra-ma-y-a-na, Phật giáo', matchTarget: 'Ấn Độ cổ – trung đại' },
        { id: 'e3', label: 'Tứ đại phát minh (giấy, in, la bàn, thuốc súng), Nho giáo', matchTarget: 'Trung Hoa cổ – trung đại' },
        { id: 'e4', label: 'Chữ hình nêm, Bộ luật Ha-mu-ra-bi, tháp Zig-gu-rat', matchTarget: 'Lưỡng Hà cổ đại' },
      ],
      explanation: 'Các nền văn minh phương Đông sớm hình thành ở lưu vực sông lớn và để lại những phát minh nền tảng cho nhân loại.',
    },
    scene3DId: 'scene-egypt-giza',
    interactiveQuestions: [
      {
        id: 'iq-10-4-1',
        question: 'Phát minh toán học quan trọng nào của cư dân Ấn Độ cổ đại được sử dụng phổ biến trên toàn thế giới ngày nay?',
        options: ['Hệ thống 10 chữ số và chữ số 0', 'Định lí Py-ta-go', 'Hệ đếm cơ số 60', 'Bảng cửu chương La Mã'],
        correctIndex: 0,
        explanation: 'Người Ấn Độ cổ đại sáng tạo hệ thống 10 chữ số, đặc biệt là số 0, sau đó người Ả Rập truyền bá sang châu Âu.',
      },
      {
        id: 'iq-10-4-2',
        question: 'Tứ đại phát minh của văn minh Trung Hoa thời cổ – trung đại gồm những thành tựu nào?',
        options: [
          'Kĩ thuật làm giấy, kĩ thuật in, thuốc súng và la bàn',
          'Kĩ thuật làm gốm, luyện sắt, dệt lụa và đóng tàu',
          'Kĩ thuật ướp xác, làm thủy tinh, chế tạo bánh xe và lịch dương',
          'Kĩ thuật làm đồng hồ nước, kính thiên văn, máy hơi nước và la bàn',
        ],
        correctIndex: 0,
        explanation: 'Giấy, kĩ thuật in, la bàn và thuốc súng là bốn phát minh kĩ thuật vĩ đại của Trung Hoa.',
      },
    ],
    mindMap: {
      id: 'mm-10-4',
      label: 'Văn minh phương Đông cổ – trung đại',
      children: [
        { id: 'mm-10-4-a', label: 'Ai Cập (Sông Nin)', children: [{ id: 'mm-10-4-a1', label: 'Chữ tượng hình, Kim tự tháp, Hình học' }] },
        { id: 'mm-10-4-b', label: 'Ấn Độ (Sông Ấn – Hằng)', children: [{ id: 'mm-10-4-b1', label: 'Chữ Phạn, Số 0, Phật giáo, Hin-đu giáo' }] },
        { id: 'mm-10-4-c', label: 'Trung Hoa (Hoàng Hà – Trường Giang)', children: [{ id: 'mm-10-4-c1', label: 'Chữ Hán, Nho giáo, Tứ đại phát minh' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-4-1', category: 'thanh_tuu', grade: 10, lessonId: 'ls10-b4', front: 'Tứ đại phát minh của Trung Hoa cổ – trung đại là gì?', back: 'Kĩ thuật làm giấy, kĩ thuật in, la bàn và thuốc súng.', sourceRef: BOOK_10 },
      { id: 'fc-10-4-2', category: 'thanh_tuu', grade: 10, lessonId: 'ls10-b4', front: 'Hai bộ sử thi nổi tiếng của Ấn Độ cổ đại?', back: 'Ma-ha-bha-ra-ta và Ra-ma-y-a-na.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b5',
    grade: 10,
    themeNumber: 3,
    themeTitle: 'Chủ đề 3: Một số nền văn minh thế giới thời kì cổ – trung đại',
    lessonNumber: 5,
    title: 'Bài 5: Một số nền văn minh phương Tây thời kì cổ – trung đại',
    textbookRef: BOOK_10,
    objectives: [
      'Phân tích được cơ sở hình thành và thành tựu tiêu biểu của văn minh Hy Lạp – La Mã cổ đại.',
      'Trình bày được bối cảnh, thành tựu và ý nghĩa lịch sử của phong trào Văn hóa Phục hưng thời trung đại.',
    ],
    learningOutcomes: [
      'Nêu được những đóng góp nền tảng của Hy Lạp – La Mã về chữ cái Latinh, khoa học, triết học, kiến trúc, thể thao Olympic và pháp luật.',
      'Giải thích được tinh thần nhân văn và vai trò mở đường của Văn hóa Phục hưng đối với văn minh châu Âu cận đại.',
    ],
    keyKnowledge: [
      {
        heading: '1. Văn minh Hy Lạp – La Mã cổ đại',
        points: [
          'Hình thành ven Địa Trung Hải với nhiều vũng vịnh, thuận lợi phát triển thương mại biển và chế độ thành bang.',
          'Thành tựu: Hệ chữ cái Hy Lạp và hệ chữ cái La-tinh + chữ số La Mã; sử thi I-li-át và Ô-đi-xê (Hô-me); định lí Ta-lét, Py-ta-go, Ơ-clít, Ác-si-mét; triết học duy vật & duy tâm (Xô-crát, Pla-tôn, A-ri-xtốt); đền Pác-tê-nông, Đấu trường Cô-li-dê; Đại hội Ô-lim-pích.',
        ],
      },
      {
        heading: '2. Văn minh thời Phục hưng (thế kỉ XIV – XVII)',
        points: [
          'Khởi phát từ các thành thị I-ta-li-a thế kỉ XIV, lan rộng khắp Tây Âu, gắn liền với sự lớn mạnh của giai cấp tư sản.',
          'Thành tựu: Văn học (Đan-tê, Xéc-van-tét, Sếch-xpia); Hội họa – điêu khắc (Lê-ô-na đơ Vanh-xi, Mi-ken-lăng-giơ, Ra-pha-en); Khoa học tự nhiên (Cô-péc-ních, Ga-li-lê, Bru-nô) với thuyết Nhật tâm.',
          'Ý nghĩa: Lên án giáo hội phong kiến khắt khe, đề cao giá trị con người (Chủ nghĩa nhân văn), mở đường cho khoa học cận đại.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Ác-si-mét (Archimedes)', time: '287 – 212 TCN', role: 'Nhà toán học, vật lí học kiệt xuất Hy Lạp cổ đại (nguyên lí đòn bẩy, lực đẩy Ác-si-mét).' },
      { name: 'Lê-ô-na đơ Vanh-xi (Leonardo da Vinci)', time: '1452 – 1519', role: 'Danh họa, nhà khoa học thiên tài thời Phục hưng (Mona Lisa, Bữa ăn tối cuối cùng).' },
      { name: 'Ni-cô-lai Cô-péc-ních', time: '1473 – 1543', role: 'Đề xuất thuyết Nhật tâm, tạo bước ngoặt trong thiên văn học.' },
    ],
    historicalSources: [
      {
        title: 'Lời khắc tại Học viện của Pla-tôn (A-ten)',
        quote: 'Không ai không am hiểu hình học được bước vào đây.',
        origin: 'Truyền thống học thuật Hy Lạp cổ đại',
        question: 'Câu nói thể hiện thái độ nào của người Hy Lạp cổ đại đối với khoa học?',
        guideAnswer: 'Thể hiện sự đề cao tư duy logic, khái quát hóa khoa học và toán học làm nền tảng cho triết học.',
      },
    ],
    visualCaption: 'Đền Parthenon (A-ten) và Đấu trường Colosseum (Rô-ma) tiêu biểu cho nghệ thuật kiến trúc phương Tây cổ đại.',
    mapFocus: { region: 'europe', center: [18.0, 39.5], zoom: 4, label: 'Không gian Địa Trung Hải (Hy Lạp – La Mã)', description: 'Trung tâm của văn minh Hy Lạp – La Mã cổ đại và phong trào Phục hưng I-ta-li-a.' },
    timelineIds: ['tl-447bc-parthenon', 'tl-1400-renaissance'],
    activity2D: {
      id: 'act2d-ls10-b5',
      type: 'character_event_match',
      title: 'Ghép danh nhân phương Tây với thành tựu',
      instruction: 'Nối tên danh nhân với đóng góp lịch sử tiêu biểu.',
      items: [
        { id: 'w1', label: 'Hô-me (Homer)', matchTarget: 'Tác giả sử thi I-li-át và Ô-đi-xê' },
        { id: 'w2', label: 'Lê-ô-na đơ Vanh-xi', matchTarget: 'Họa sĩ kiệt tác Mona Lisa (Phục hưng)' },
        { id: 'w3', label: 'Ni-cô-lai Cô-péc-ních', matchTarget: 'Đề xuất thuyết Nhật tâm' },
        { id: 'w4', label: 'Uy-li-am Sếch-xpia', matchTarget: 'Nhà soạn kịch vĩ đại với Rô-mê-ô và Giu-li-ét, Hăm-lét' },
      ],
      explanation: 'Văn minh Hy Lạp – La Mã và Phục hưng đặt nền móng trực tiếp cho hệ chữ viết, khoa học và nghệ thuật hiện đại.',
    },
    scene3DId: 'scene-greece-parthenon',
    interactiveQuestions: [
      {
        id: 'iq-10-5-1',
        question: 'Quốc gia nào là quê hương khởi phát của phong trào Văn hóa Phục hưng vào thế kỉ XIV?',
        options: ['I-ta-li-a', 'Anh', 'Pháp', 'Đức'],
        correctIndex: 0,
        explanation: 'I-ta-li-a có các thành thị thương mại phát triển sớm (Phlo-ren-xơ, Vơ-ni-dơ) và bảo lưu nhiều di sản La Mã cổ đại.',
      },
    ],
    mindMap: {
      id: 'mm-10-5',
      label: 'Văn minh phương Tây cổ – trung đại',
      children: [
        { id: 'mm-10-5-a', label: 'Hy Lạp – La Mã cổ đại', children: [{ id: 'mm-10-5-a1', label: 'Chữ Latinh, Toán – Lí, Parthenon, Colosseum, Olympic' }] },
        { id: 'mm-10-5-b', label: 'Văn hóa Phục hưng', children: [{ id: 'mm-10-5-b1', label: 'Chủ nghĩa nhân văn, Hội họa, Thuyết Nhật tâm' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-5-1', category: 'thanh_tuu', grade: 10, lessonId: 'ls10-b5', front: 'Tư tưởng cốt lõi của phong trào Văn hóa Phục hưng là gì?', back: 'Chủ nghĩa nhân văn – đề cao giá trị, trí tuệ và tự do của con người.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b6',
    grade: 10,
    themeNumber: 4,
    themeTitle: 'Chủ đề 4: Các cuộc cách mạng công nghiệp trong lịch sử thế giới',
    lessonNumber: 6,
    title: 'Bài 6: Cách mạng công nghiệp thời kì cận đại',
    textbookRef: BOOK_10,
    objectives: [
      'Trình bày được bối cảnh, thành tựu tiêu biểu của Cách mạng công nghiệp lần thứ nhất và lần thứ hai.',
      'Phân tích được tác động kinh tế, xã hội và văn hóa của hai cuộc cách mạng công nghiệp thời cận đại.',
    ],
    learningOutcomes: [
      'Nêu được vai trò của máy hơi nước (Giêm Oát), đầu máy xe lửa, động cơ đốt trong, điện năng và dây chuyền sản xuất hàng loạt.',
      'Phân tích được sự chuyển biến từ lao động thủ công sang sản xuất cơ khí hóa, đô thị hóa và sự hình thành hai giai cấp tư sản – vô sản.',
    ],
    keyKnowledge: [
      {
        heading: '1. Cách mạng công nghiệp lần thứ nhất (nửa sau TK XVIII – giữa TK XIX)',
        points: [
          'Khởi phát tại nước Anh trong ngành dệt (máy kéo sợi Gien-ni 1764, máy dệt chạy bằng sức nước).',
          'Đột phá trung tâm: năm 1784, Giêm Oát phát minh và hoàn thiện máy hơi nước, giải phóng nhà máy khỏi sự phụ thuộc vào nguồn nước.',
          'Giao thông: tàu thủy chạy bằng hơi nước (Phơn-tơn, 1807), đầu máy xe lửa chạy trên đường sắt (Xti-phen-xơn, 1814).',
        ],
      },
      {
        heading: '2. Cách mạng công nghiệp lần thứ hai (nửa sau TK XIX – đầu TK XX)',
        points: [
          'Diễn ra mạnh mẽ ở Anh, Pháp, Đức, Mỹ; trọng tâm là điện năng, động cơ đốt trong, hóa chất và luyện thép.',
          'Thành tựu: bóng đèn sợi đốt (Tô-mát Ê-đi-xơn, 1879), điện thoại (A.G. Ben, 1876), máy bay (anh em nhà Rai, 1903), ô tô và dây chuyền lắp ráp hàng loạt.',
          'Tác động: năng suất lao động tăng vọt, hình thành các đô thị công nghiệp lớn, nhưng cũng làm gia tăng ô nhiễm môi trường và mâu thuẫn tư sản – vô sản.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Giêm Oát (James Watt)', time: '1784', role: 'Hoàn thiện máy hơi nước, mở đầu kỉ nguyên cơ khí hóa.' },
      { name: 'Tô-mát Ê-đi-xơn (Thomas Edison)', time: '1879', role: 'Phát minh bóng đèn điện và hệ thống phân phối điện thương mại.' },
      { name: 'Anh em nhà Rai (Wright)', time: '1903', role: 'Thực hiện chuyến bay đầu tiên bằng máy bay có động cơ.' },
    ],
    historicalSources: [
      {
        title: 'Biến đổi sản xuất công nghiệp thế kỉ XIX',
        quote: 'Máy hơi nước đã cho phép các nhà máy mọc lên ở bất cứ đâu, làm thay đổi căn bản bộ mặt thành thị và nhịp sống nhân loại.',
        origin: 'Tư liệu tổng hợp lịch sử kinh tế cận đại (SGK Lịch sử 10)',
        question: 'Tại sao máy hơi nước được coi là biểu tượng của Cách mạng công nghiệp lần thứ nhất?',
        guideAnswer: 'Vì máy hơi nước tạo nguồn động lực ổn định, ứng dụng đồng thời trong dệt, luyện kim, khai mỏ và giao thông vận tải.',
      },
    ],
    visualCaption: 'Từ xưởng thủ công đến nhà máy hơi nước và dây chuyền điện khí hóa trong thế kỉ XVIII – đầu XX.',
    mapFocus: { region: 'europe', center: [-1.5, 53.0], zoom: 5, label: 'Man-che-xtơ & Bơ-minh-ham (Anh)', description: 'Cái nôi của Cách mạng công nghiệp lần thứ nhất.' },
    timelineIds: ['tl-1784-watt', 'tl-1879-edison'],
    activity2D: {
      id: 'act2d-ls10-b6',
      type: 'period_comparison',
      title: 'So sánh Cách mạng công nghiệp lần thứ nhất và lần thứ hai',
      instruction: 'Ghép mỗi đặc trưng kĩ thuật với đúng cuộc cách mạng công nghiệp.',
      items: [
        { id: 'i1', label: 'Máy hơi nước (Giêm Oát), đầu máy xe lửa, cơ khí hóa', matchTarget: 'CMCN lần thứ nhất' },
        { id: 'i2', label: 'Điện năng, động cơ đốt trong, dây chuyền lắp ráp hàng loạt', matchTarget: 'CMCN lần thứ hai' },
        { id: 'i3', label: 'Khởi phát từ nước Anh trong ngành công nghiệp dệt', matchTarget: 'CMCN lần thứ nhất' },
        { id: 'i4', label: 'Phát minh điện thoại, máy bay, ô tô, luyện thép Bét-xơ-me', matchTarget: 'CMCN lần thứ hai' },
      ],
      explanation: 'CMCN 1.0 gắn với hơi nước – cơ khí hóa; CMCN 2.0 gắn với điện năng – sản xuất hàng loạt.',
    },
    scene3DId: 'scene-industrial-steam',
    interactiveQuestions: [
      {
        id: 'iq-10-6-1',
        question: 'Phát minh nào năm 1784 đánh dấu bước nhảy vọt quyết định của Cách mạng công nghiệp lần thứ nhất?',
        options: ['Máy hơi nước của Giêm Oát', 'Bóng đèn sợi đốt của Ê-đi-xơn', 'Máy bay của anh em nhà Rai', 'Máy tính điện tử ENIAC'],
        correctIndex: 0,
        explanation: 'Máy hơi nước do Giêm Oát hoàn thiện năm 1784 cung cấp nguồn động lực mới cho công nghiệp và giao thông.',
      },
    ],
    mindMap: {
      id: 'mm-10-6',
      label: 'CMCN thời kì cận đại',
      children: [
        { id: 'mm-10-6-a', label: 'Lần 1 (TK XVIII – XIX)', children: [{ id: 'mm-10-6-a1', label: 'Anh, Máy hơi nước, Tàu hỏa' }] },
        { id: 'mm-10-6-b', label: 'Lần 2 (TK XIX – XX)', children: [{ id: 'mm-10-6-b1', label: 'Điện, Động cơ đốt trong, Dây chuyền' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-6-1', category: 'nien_dai', grade: 10, lessonId: 'ls10-b6', front: 'Năm 1784 gắn với phát minh nào?', back: 'Giêm Oát hoàn thiện máy hơi nước.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b7',
    grade: 10,
    themeNumber: 4,
    themeTitle: 'Chủ đề 4: Các cuộc cách mạng công nghiệp trong lịch sử thế giới',
    lessonNumber: 7,
    title: 'Bài 7: Cách mạng công nghiệp thời kì hiện đại',
    textbookRef: BOOK_10,
    objectives: [
      'Nêu được thành tựu tiêu biểu của Cách mạng công nghiệp lần thứ ba và lần thứ tư.',
      'Phân tích được cơ hội và thách thức của chuyển đổi số, trí tuệ nhân tạo đối với kinh tế – xã hội hiện đại.',
    ],
    learningOutcomes: [
      'Trình bày được dấu mốc ra đời của máy tính điện tử, Internet, tự động hóa (CMCN 3.0) và AI, IoT, dữ liệu lớn, công nghệ sinh học (CMCN 4.0).',
      'Vận dụng được kiến thức để nhận diện tác động tích cực và tiêu cực (an ninh mạng, việc làm, môi trường) của CMCN hiện đại.',
    ],
    keyKnowledge: [
      {
        heading: '1. Cách mạng công nghiệp lần thứ ba (nửa sau thế kỉ XX)',
        points: [
          'Khởi đầu từ Mỹ với sự ra đời của máy tính điện tử (ENIAC 1946), chất bán dẫn, mạch tích hợp và mạng Internet (ARPANET 1969, World Wide Web 1989–1991).',
          'Đưa sản xuất sang giai đoạn tự động hóa dựa trên máy tính và công nghệ thông tin; chinh phục vũ trụ (Vệ tinh Sputnik 1957, tàu Apollo 11 lên Mặt Trăng 1969).',
        ],
      },
      {
        heading: '2. Cách mạng công nghiệp lần thứ tư (đầu thế kỉ XXI đến nay)',
        points: [
          'Dựa trên sự hội tụ kĩ thuật số, vật lí và sinh học: Trí tuệ nhân tạo (AI), Internet vạn vật (IoT), Dữ liệu lớn (Big Data), điện toán đám mây, in 3D, năng lượng tái tạo.',
          'Tác động hai mặt: nâng cao năng suất, kết nối toàn cầu, giáo dục và y tế thông minh; đồng thời đặt ra thách thức về phân hóa lao động, bảo mật dữ liệu và đạo đức công nghệ.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Tim Béc-nơ-li (Tim Berners-Lee)', time: '1989', role: 'Phát minh World Wide Web (WWW), mở ra kỉ nguyên kết nối tri thức toàn cầu.' },
      { name: 'I-u-ri Ga-ga-rin', time: '12/04/1961', role: 'Con người đầu tiên bay vào vũ trụ trên tàu Phương Đông (Liên Xô).' },
    ],
    historicalSources: [
      {
        title: 'Đặc trưng của Cách mạng công nghiệp lần thứ tư',
        quote: 'Cuộc cách mạng công nghiệp thứ tư làm mờ ranh giới giữa thế giới vật lí, thế giới số và thế giới sinh học.',
        origin: 'Tổng hợp tài liệu Diễn đàn Kinh tế Thế giới (WEF), SGK Lịch sử 10',
        question: 'Học sinh THPT cần chuẩn bị năng lực nào để thích ứng với CMCN 4.0?',
        guideAnswer: 'Năng lực tự học suốt đời, tư duy phản biện, năng lực số, ngoại ngữ và đạo đức công dân số.',
      },
    ],
    visualCaption: 'Tiến trình từ máy tính điện tử, tự động hóa đến kết nối số và công nghệ thông minh.',
    mapFocus: { region: 'world', center: [-122.0, 37.4], zoom: 2, label: 'Thung lũng Silicon & Các trung tâm công nghệ toàn cầu', description: 'Trung tâm khởi phát của máy tính cá nhân, Internet và công nghệ số.' },
    timelineIds: ['tl-1969-internet'],
    activity2D: {
      id: 'act2d-ls10-b7',
      type: 'timeline_sort',
      title: 'Sắp xếp bốn cuộc cách mạng công nghiệp theo tiến trình lịch sử',
      instruction: 'Sắp xếp đặc trưng lõi của 4 cuộc CMCN từ lần 1 đến lần 4.',
      items: [
        { id: 'c1', label: 'Cơ khí hóa bằng năng lượng nước và hơi nước', order: 1 },
        { id: 'c2', label: 'Sản xuất hàng loạt bằng điện năng và dây chuyền', order: 2 },
        { id: 'c3', label: 'Tự động hóa nhờ máy tính điện tử và Internet', order: 3 },
        { id: 'c4', label: 'Hệ thống thực – ảo, Trí tuệ nhân tạo (AI), IoT, Big Data', order: 4 },
      ],
      explanation: 'Bốn cuộc cách mạng công nghiệp phản ánh bước tiến không ngừng từ cơ khí hóa, điện khí hóa, tự động hóa đến thông minh hóa.',
    },
    scene3DId: 'scene-industrial-steam',
    interactiveQuestions: [
      {
        id: 'iq-10-7-1',
        question: 'Thành tựu nào gắn liền với Cách mạng công nghiệp lần thứ ba?',
        options: ['Máy tính điện tử, chất bán dẫn và mạng Internet', 'Máy hơi nước và đầu máy xe lửa', 'Máy kéo sợi Gien-ni', 'Động cơ hơi nước chạy tàu thủy'],
        correctIndex: 0,
        explanation: 'CMCN lần thứ ba (nửa sau thế kỉ XX) đặc trưng bởi công nghệ thông tin, máy tính điện tử và Internet.',
      },
    ],
    mindMap: {
      id: 'mm-10-7',
      label: 'CMCN thời kì hiện đại',
      children: [
        { id: 'mm-10-7-a', label: 'Lần 3 (Nửa sau TK XX)', children: [{ id: 'mm-10-7-a1', label: 'Máy tính, Internet, Tự động hóa, Vũ trụ' }] },
        { id: 'mm-10-7-b', label: 'Lần 4 (TK XXI)', children: [{ id: 'mm-10-7-b1', label: 'AI, IoT, Big Data, In 3D, Công nghệ sinh học' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-7-1', category: 'nien_dai', grade: 10, lessonId: 'ls10-b7', front: 'World Wide Web (WWW) được Tim Berners-Lee phát minh năm nào?', back: 'Năm 1989.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b8',
    grade: 10,
    themeNumber: 5,
    themeTitle: 'Chủ đề 5: Văn minh Đông Nam Á thời kì cổ – trung đại',
    lessonNumber: 8,
    title: 'Bài 8: Hành trình phát triển và thành tựu của văn minh Đông Nam Á thời kì cổ – trung đại',
    textbookRef: BOOK_10,
    objectives: [
      'Trình bày được cơ sở hình thành và các giai đoạn phát triển của văn minh Đông Nam Á thời cổ – trung đại.',
      'Nêu được những thành tựu tiêu biểu về tín ngưỡng, tôn giáo, chữ viết, văn học, kiến trúc và điêu khắc.',
    ],
    learningOutcomes: [
      'Phân tích được sự kết hợp giữa nền tảng văn hóa bản địa (nông nghiệp lúa nước) với sự tiếp thu chọn lọc văn minh Ấn Độ và Trung Hoa.',
      'Kể tên và nêu giá trị các công trình tiêu biểu: Ăng-co Vát, Bô-rô-bu-đua, Thánh địa Mỹ Sơn, Chùa Vàng Suê-đa-gôn.',
    ],
    keyKnowledge: [
      {
        heading: '1. Cơ sở hình thành và hành trình phát triển',
        points: [
          'Cơ sở tự nhiên: khí hậu nhiệt đới gió mùa, hệ thống sông lớn và biển đảo thuận lợi nông nghiệp lúa nước và thương mại biển.',
          'Ba giai đoạn phát triển: (1) Từ đầu Công nguyên đến TK VII: hình thành các quốc gia sơ kì (Phù Nam, Chăm-pa...); (2) Từ TK VII đến TK XV: phát triển rực rỡ (Đại Việt, Ăng-co, Pa-gan, Xri Vi-giay-a, Ma-gia-pa-hít); (3) Từ TK XVI đến XIX: chuyển biến mạnh trước ảnh hưởng phương Tây.',
        ],
      },
      {
        heading: '2. Thành tựu tiêu biểu',
        points: [
          'Tín ngưỡng bản địa (thờ cúng tổ tiên, phồn thực, thần tự nhiên) hòa quyện cùng Phật giáo, Hin-đu giáo, Hồi giáo, Công giáo.',
          'Chữ viết: sáng tạo chữ Chăm cổ, chữ Khơ-me cổ, chữ Thái, chữ Nôm trên cơ sở chữ Phạn và chữ Hán.',
          'Kiến trúc – điêu khắc: Ăng-co Vát, Ăng-co Thom (Cam-pu-chia), Bô-rô-bu-đua (In-đô-nê-xi-a), Thánh địa Mỹ Sơn (Việt Nam), Thạt Luổng (Lào), Chùa Vàng (Mi-an-ma).',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Quần thể Ăng-co Vát', time: 'Thế kỉ XII', role: 'Đỉnh cao kiến trúc đền núi của vương quốc Cam-pu-chia thời Ăng-co.' },
      { name: 'Đền Bô-rô-bu-đua', time: 'Thế kỉ VIII – IX', role: 'Công trình Phật giáo Đại thừa đồ sộ nhất thế giới tại đảo Gia-va (In-đô-nê-xi-a).' },
    ],
    historicalSources: [
      {
        title: 'Đặc trưng văn minh Đông Nam Á',
        quote: 'Văn minh Đông Nam Á thống nhất trong đa dạng: chung nền tảng nông nghiệp lúa nước bản địa nhưng mỗi dân tộc lại sáng tạo bản sắc riêng.',
        origin: 'Tổng hợp học liệu SGK Lịch sử 10 – Kết nối tri thức',
        question: 'Vì sao nói văn minh Đông Nam Á tiếp thu văn minh bên ngoài một cách chủ động và sáng tạo?',
        guideAnswer: 'Cư dân Đông Nam Á không sao chép nguyên xi mà bản địa hóa chữ viết, tôn giáo, kiến trúc Ấn Độ và Trung Hoa phù hợp đời sống bản địa.',
      },
    ],
    visualCaption: 'Các trung tâm kiến trúc đá và gạch nung đặc sắc của Đông Nam Á thời cổ – trung đại.',
    mapFocus: { region: 'sea', center: [104.5, 13.4], zoom: 5, label: 'Khu vực Đông Nam Á cổ – trung đại', description: 'Các trung tâm Phù Nam, Chăm-pa, Đại Việt, Ăng-co, Xri Vi-giay-a.' },
    timelineIds: ['tl-1113-angkor', 'tl-400-myson'],
    activity2D: {
      id: 'act2d-ls10-b8',
      type: 'event_date_match',
      title: 'Nhận diện công trình kiến trúc Đông Nam Á',
      instruction: 'Ghép mỗi di sản kiến trúc với quốc gia hiện nay.',
      items: [
        { id: 'se1', label: 'Quần thể Ăng-co Vát', matchTarget: 'Cam-pu-chia' },
        { id: 'se2', label: 'Đền Bô-rô-bu-đua', matchTarget: 'In-đô-nê-xi-a' },
        { id: 'se3', label: 'Thánh địa Mỹ Sơn', matchTarget: 'Việt Nam' },
        { id: 'se4', label: 'Thạt Luổng', matchTarget: 'Lào' },
      ],
      explanation: 'Các công trình kiến trúc đá, gạch nung Đông Nam Á thể hiện trình độ kĩ thuật xây dựng và mĩ thuật bậc thầy.',
    },
    scene3DId: 'scene-my-son',
    interactiveQuestions: [
      {
        id: 'iq-10-8-1',
        question: 'Nền tảng kinh tế chung tạo nên bản sắc văn minh Đông Nam Á cổ – trung đại là gì?',
        options: ['Nông nghiệp trồng lúa nước kết hợp thương mại biển', 'Chăn nuôi du mục thảo nguyên', 'Khai thác công nghiệp nặng', 'Săn bắn vùng cực'],
        correctIndex: 0,
        explanation: 'Điều kiện nhiệt đới gió mùa và sông biển tạo nên nền nông nghiệp lúa nước cùng mạng lưới hải thương sôi động.',
      },
    ],
    mindMap: {
      id: 'mm-10-8',
      label: 'Văn minh Đông Nam Á cổ – trung đại',
      children: [
        { id: 'mm-10-8-a', label: 'Cơ sở', children: [{ id: 'mm-10-8-a1', label: 'Bản địa lúa nước + Giao lưu Ấn Độ, Trung Hoa' }] },
        { id: 'mm-10-8-b', label: 'Thành tựu', children: [{ id: 'mm-10-8-b1', label: 'Chữ viết riêng, Tín ngưỡng đa dạng, Ăng-co Vát, Bô-rô-bu-đua' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-8-1', category: 'dia_danh', grade: 10, lessonId: 'ls10-b8', front: 'Đền Bô-rô-bu-đua thuộc quốc gia nào?', back: 'In-đô-nê-xi-a (xây dựng khoảng thế kỉ VIII – IX).', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b9',
    grade: 10,
    themeNumber: 6,
    themeTitle: 'Chủ đề 6: Một số nền văn minh trên đất nước Việt Nam (trước năm 1858)',
    lessonNumber: 9,
    title: 'Bài 9: Cơ sở hình thành văn minh Văn Lang – Âu Lạc',
    textbookRef: BOOK_10,
    objectives: [
      'Phân tích được điều kiện tự nhiên và cơ sở xã hội dẫn tới sự ra đời của văn minh Văn Lang – Âu Lạc.',
      'Giải thích được vai trò của kĩ thuật luyện kim đồng – sắt và nhu cầu trị thủy, chống ngoại xâm.',
    ],
    learningOutcomes: [
      'Xác định được không gian hình thành ở lưu vực sông Hồng, sông Mã, sông Cả gắn liền với văn hóa Đông Sơn.',
      'Trình bày được tác động của công cụ đồng thau, sắt tới năng suất nông nghiệp và phân hóa xã hội.',
    ],
    keyKnowledge: [
      {
        heading: '1. Điều kiện tự nhiên',
        points: [
          'Hình thành trên lưu vực các con sông lớn ở Bắc Bộ và Bắc Trung Bộ (sông Hồng, sông Mã, sông Cả) với đất phù sa màu mỡ, khí hậu nhiệt đới ẩm gió mùa.',
          'Giàu khoáng sản đồng, thiếc, sắt giúp kĩ thuật luyện kim phát triển rực rỡ (văn hóa Phùng Nguyên → Đồng Đậu → Gò Mun → Đông Sơn).',
        ],
      },
      {
        heading: '2. Cơ sở kinh tế – xã hội',
        points: [
          'Công cụ kim khí (lưỡi cày đồng, rìu, cuốc) thúc đẩy nông nghiệp lúa nước phát triển mạnh, tạo sản phẩm dư thừa và phân hóa xã hội.',
          'Nhu cầu liên kết các bộ lạc để trị thủy đắp đê sông Hồng và chống giặc ngoại xâm dẫn đến sự ra đời nhà nước Văn Lang (khoảng thế kỉ VII TCN) và Âu Lạc (thế kỉ III TCN).',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Văn hóa Đông Sơn', time: 'Khoảng thế kỉ VII TCN – thế kỉ I SCN', role: 'Cơ sở khảo cổ trực tiếp của nền văn minh Văn Lang – Âu Lạc.' },
      { name: 'An Dương Vương (Thục Phán)', time: 'Thế kỉ III TCN', role: 'Lập nước Âu Lạc, định đô và xây dựng thành Cổ Loa.' },
    ],
    historicalSources: [
      {
        title: 'Bằng chứng khảo cổ văn hóa Đông Sơn',
        quote: 'Các di chỉ Đông Sơn (Thanh Hóa), Cổ Loa (Hà Nội), Làng Cả (Phú Thọ) phát hiện hàng nghìn lưỡi cày đồng, mũi tên đồng và trống đồng minh chứng cho trình độ tổ chức xã hội cao.',
        origin: 'Viện Khảo cổ học Việt Nam, SGK Lịch sử 10',
        question: 'Lưỡi cày đồng Đông Sơn chứng minh bước tiến gì trong sản xuất?',
        guideAnswer: 'Chứng minh cư dân Việt cổ đã sử dụng sức kéo trâu bò, khai phá hiệu quả đồng bằng châu thổ sông Hồng.',
      },
    ],
    visualCaption: 'Lưu vực sông Hồng – sông Mã – sông Cả là cái nôi của văn minh sông Hồng (Văn Lang – Âu Lạc).',
    mapFocus: { region: 'vietnam', center: [105.87, 21.12], zoom: 8, label: 'Phong Châu & Cổ Loa', description: 'Kinh đô của nhà nước Văn Lang (Phú Thọ) và Âu Lạc (Đông Anh, Hà Nội).' },
    timelineIds: ['tl-700bc-vanlang', 'tl-208bc-coloa'],
    activity2D: {
      id: 'act2d-ls10-b9',
      type: 'timeline_sort',
      title: 'Tiến trình các giai đoạn khảo cổ dẫn tới văn minh Đông Sơn',
      instruction: 'Sắp xếp 4 giai đoạn khảo cổ học tiêu biểu ở Bắc Bộ theo đúng thứ tự thời gian.',
      items: [
        { id: 'ds1', label: 'Văn hóa Phùng Nguyên (sơ kì đồ đồng)', order: 1 },
        { id: 'ds2', label: 'Văn hóa Đồng Đậu (trung kì đồ đồng)', order: 2 },
        { id: 'ds3', label: 'Văn hóa Gò Mun (hậu kì đồ đồng)', order: 3 },
        { id: 'ds4', label: 'Văn hóa Đông Sơn (đỉnh cao đồ đồng – sơ kì đồ sắt)', order: 4 },
      ],
      explanation: 'Sự phát triển liên tục Phùng Nguyên – Đồng Đậu – Gò Mun – Đông Sơn khẳng định nguồn gốc bản địa lâu đời của người Việt cổ.',
    },
    scene3DId: 'scene-co-loa',
    interactiveQuestions: [
      {
        id: 'iq-10-9-1',
        question: 'Hai nhu cầu bức thiết thúc đẩy sự liên kết các bộ lạc thành nhà nước Văn Lang – Âu Lạc là gì?',
        options: [
          'Trị thủy làm nông nghiệp và đấu tranh chống ngoại xâm',
          'Mở rộng thương mại sang châu Âu và khai thác dầu mỏ',
          'Xây dựng kim tự tháp và chinh phục sa mạc',
          'Phát triển hàng hải viễn dương sang châu Mỹ',
        ],
        correctIndex: 0,
        explanation: 'Trị thủy đắp đê bảo vệ mùa màng và chống ngoại xâm đã thúc đẩy sự ra đời sớm của nhà nước đầu tiên.',
      },
    ],
    mindMap: {
      id: 'mm-10-9',
      label: 'Cơ sở văn minh Văn Lang – Âu Lạc',
      children: [
        { id: 'mm-10-9-a', label: 'Tự nhiên', children: [{ id: 'mm-10-9-a1', label: 'Sông Hồng – Mã – Cả, phù sa, mỏ đồng' }] },
        { id: 'mm-10-9-b', label: 'Xã hội', children: [{ id: 'mm-10-9-b1', label: 'Văn hóa Đông Sơn, trị thủy, chống ngoại xâm' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-9-1', category: 'dia_danh', grade: 10, lessonId: 'ls10-b9', front: 'Kinh đô của nhà nước Văn Lang và Âu Lạc lần lượt là?', back: 'Văn Lang: Phong Châu (Phú Thọ); Âu Lạc: Cổ Loa (Đông Anh, Hà Nội).', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b10',
    grade: 10,
    themeNumber: 6,
    themeTitle: 'Chủ đề 6: Một số nền văn minh trên đất nước Việt Nam (trước năm 1858)',
    lessonNumber: 10,
    title: 'Bài 10: Đời sống vật chất, tinh thần và tổ chức xã hội của văn minh Văn Lang – Âu Lạc',
    textbookRef: BOOK_10,
    objectives: [
      'Mô tả được tổ chức nhà nước sơ khai của Văn Lang và Âu Lạc.',
      'Trình bày được thành tựu tiêu biểu về đời sống vật chất (trống đồng, thành Cổ Loa, nỏ liên châu) và đời sống tinh thần.',
    ],
    learningOutcomes: [
      'Nêu được cấu trúc tổ chức nhà nước Văn Lang (Vua Hùng – Lạc hầu, Lạc tướng – Bồ chính) và bước phát triển thời Âu Lạc.',
      'Phân tích được giá trị lịch sử – nghệ thuật của trống đồng Đông Sơn và công trình thành Cổ Loa.',
    ],
    keyKnowledge: [
      {
        heading: '1. Tổ chức xã hội và nhà nước',
        points: [
          'Nhà nước Văn Lang ra đời khoảng thế kỉ VII TCN: đứng đầu là Hùng Vương, giúp việc có Lạc hầu, cả nước chia 15 bộ do Lạc tướng đứng đầu, đơn vị cơ sở là chiềng/chạ do Bồ chính quản lí.',
          'Nhà nước Âu Lạc (khoảng 208 TCN – 179 TCN): An Dương Vương kế thừa bộ máy Văn Lang, mở rộng lãnh thổ, quân đội mạnh với nỏ bắn nhiều mũi tên và thành Cổ Loa kiên cố.',
        ],
      },
      {
        heading: '2. Đời sống vật chất và tinh thần',
        points: [
          'Vật chất: ăn cơm gạo tẻ/nếp, rau củ, cá; ở nhà sàn mái cong; đi lại bằng thuyền; kĩ thuật đúc đồng đỉnh cao với trống đồng Ngọc Lũ, thạp đồng Đào Thịnh; thành Cổ Loa có 3 vòng thành xoáy trôn ốc kết hợp hào nước.',
          'Tinh thần: tín ngưỡng thờ cúng tổ tiên, thờ Mặt Trời, tín ngưỡng phồn thực; lễ hội mùa xuân, đua thuyền, giã gạo; phong tục ăn trầu, nhuộm răng, xăm mình.',
        ],
        highlight: 'Trống đồng Đông Sơn là biểu tượng hội tụ trình độ kĩ thuật đúc đồng, tư duy thẩm mĩ và thế giới quan của người Việt cổ.',
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Trống đồng Ngọc Lũ', time: 'Khoảng thế kỉ III – II TCN', role: 'Bảo vật quốc gia, kiệt tác đỉnh cao nhất của văn hóa Đông Sơn.' },
      { name: 'Thành Cổ Loa', time: 'Thế kỉ III TCN', role: 'Tòa thành cổ quy mô lớn nhất vùng Đông Nam Á thời cổ đại với 3 vòng thành lũy kết hợp sông Hoàng Giang.' },
    ],
    historicalSources: [
      {
        title: 'Hoa văn trên mặt trống đồng Ngọc Lũ',
        quote: 'Giữa mặt trống là ngôi sao 14 cánh tượng trưng cho Mặt Trời; bao quanh là các vành họa tiết người hóa trang lông chim, nhà sàn mái cong, cảnh giã gạo, đánh trống và đàn chim Lạc bay ngược chiều kim đồng hồ.',
        origin: 'Hồ sơ Bảo vật quốc gia – Bảo tàng Lịch sử Quốc gia Việt Nam',
        question: 'Hoa văn trống đồng phản ánh những nét đặc trưng nào trong đời sống cư dân Văn Lang – Âu Lạc?',
        guideAnswer: 'Phản ánh nền nông nghiệp lúa nước (giã gạo, mặt trời), cư trú nhà sàn, giao thông sông nước và đời sống lễ hội cộng đồng phong phú.',
      },
    ],
    visualCaption: 'Trống đồng Ngọc Lũ và quần thể Thành Cổ Loa – hai biểu tượng kiệt xuất của văn minh Văn Lang – Âu Lạc.',
    mapFocus: { region: 'vietnam', center: [105.87, 21.12], zoom: 9, label: 'Khu di tích Thành Cổ Loa (Hà Nội)', description: '3 vòng thành Nội, Trung, Ngoại gắn liền với lịch sử nhà nước Âu Lạc.' },
    timelineIds: ['tl-700bc-vanlang', 'tl-208bc-coloa'],
    activity2D: {
      id: 'act2d-ls10-b10',
      type: 'event_date_match',
      title: 'Khám phá thành tựu văn minh Văn Lang – Âu Lạc',
      instruction: 'Ghép mỗi biểu tượng với ý nghĩa lịch sử tương ứng.',
      items: [
        { id: 'vl1', label: 'Trống đồng Ngọc Lũ', matchTarget: 'Đỉnh cao kĩ thuật đúc đồng và nghệ thuật Đông Sơn' },
        { id: 'vl2', label: 'Thành Cổ Loa', matchTarget: 'Kinh đô và căn cứ quân sự 3 vòng thành của Âu Lạc' },
        { id: 'vl3', label: 'Chiềng, chạ (công xã nông thôn)', matchTarget: 'Đơn vị cơ sở của xã hội Văn Lang do Bồ chính đứng đầu' },
        { id: 'vl4', label: 'Nhà sàn mái cong hình thuyền', matchTarget: 'Kiến trúc cư trú thích ứng vùng sông nước, phòng ẩm thấp' },
      ],
      explanation: 'Văn minh Văn Lang – Âu Lạc đã định hình nền tảng bản sắc văn hóa dân tộc Việt Nam.',
    },
    scene3DId: 'scene-dong-son',
    interactiveQuestions: [
      {
        id: 'iq-10-10-1',
        question: 'Đứng đầu các bộ trong bộ máy nhà nước Văn Lang là chức danh nào?',
        options: ['Lạc tướng', 'Lạc hầu', 'Bồ chính', 'Thái sư'],
        correctIndex: 0,
        explanation: 'Ở trung ương có Hùng Vương và Lạc hầu; ở 15 bộ có Lạc tướng; ở các chiềng, chạ có Bồ chính.',
      },
    ],
    mindMap: {
      id: 'mm-10-10',
      label: 'Văn minh Văn Lang – Âu Lạc',
      children: [
        { id: 'mm-10-10-a', label: 'Nhà nước', children: [{ id: 'mm-10-10-a1', label: 'Văn Lang (15 bộ) → Âu Lạc (Cổ Loa)' }] },
        { id: 'mm-10-10-b', label: 'Vật chất', children: [{ id: 'mm-10-10-b1', label: 'Lúa nước, Nhà sàn, Trống đồng, Thành Cổ Loa' }] },
        { id: 'mm-10-10-c', label: 'Tinh thần', children: [{ id: 'mm-10-10-c1', label: 'Thờ tổ tiên, Phồn thực, Lễ hội cộng đồng' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-10-1', category: 'hien_vat', grade: 10, lessonId: 'ls10-b10', front: 'Ngôi sao trung tâm trên mặt trống đồng Ngọc Lũ có bao nhiêu cánh?', back: '14 cánh (tượng trưng cho Mặt Trời).', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10, 'Hồ sơ Bảo vật quốc gia – Bảo tàng Lịch sử Quốc gia.'],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b11',
    grade: 10,
    themeNumber: 6,
    themeTitle: 'Chủ đề 6: Một số nền văn minh trên đất nước Việt Nam (trước năm 1858)',
    lessonNumber: 11,
    title: 'Bài 11: Văn minh Chăm-pa và văn minh Phù Nam',
    textbookRef: BOOK_10,
    objectives: [
      'Trình bày được cơ sở hình thành và thành tựu tiêu biểu của văn minh Chăm-pa (miền Trung) và văn minh Phù Nam (Nam Bộ).',
      'Khẳng định vị trí của hai nền văn minh trong dòng chảy thống nhất, đa dạng của lịch sử Việt Nam.',
    ],
    learningOutcomes: [
      'Nêu được cơ sở khảo cổ (văn hóa Sa Huỳnh → Chăm-pa; văn hóa tiền Óc Eo → Phù Nam) và sự tiếp biến văn hóa Ấn Độ.',
      'Mô tả được giá trị của Thánh địa Mỹ Sơn, nghệ thuật đền tháp Chăm và cảng thị Óc Eo – trung tâm thương mại biển Đông Nam Á.',
    ],
    keyKnowledge: [
      {
        heading: '1. Văn minh Chăm-pa (thế kỉ II – thế kỉ XV)',
        points: [
          'Hình thành ở duyên hải miền Trung Việt Nam trên nền văn hóa Sa Huỳnh, tiếp thu sâu sắc văn minh Ấn Độ.',
          'Thành tựu: chữ Chăm cổ trên cơ sở chữ Phạn; Hin-đu giáo (thờ thần Si-va) và Phật giáo; kĩ thuật xây đền tháp bằng gạch nung kết dính độc đáo (Thánh địa Mỹ Sơn, Phật viện Đồng Dương, tháp Pô Na-ga).',
        ],
      },
      {
        heading: '2. Văn minh Phù Nam (thế kỉ I – thế kỉ VII)',
        points: [
          'Hình thành ở vùng hạ lưu sông Mê Kông (Nam Bộ) gắn với văn hóa khảo cổ Óc Eo.',
          'Kinh tế: nông nghiệp kết hợp thương mại biển cực kì phát đạt; cảng thị Óc Eo giao thương với Ấn Độ, Trung Hoa, Ba Tư, La Mã (phát hiện tiền vàng La Mã, đồ trang sức vàng tinh xảo).',
          'Đời sống tinh thần: Hin-đu giáo và Phật giáo cùng phát triển; nghệ thuật tạc tượng Phật bằng gỗ và đá tinh tế.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Thánh địa Mỹ Sơn (Quảng Nam)', time: 'Thế kỉ IV – XIII', role: 'Khu đền tháp tôn giáo lớn nhất của vương quốc Chăm-pa, Di sản Văn hóa Thế giới (1999).' },
      { name: 'Di chỉ Óc Eo – Ba Thê (An Giang)', time: 'Thế kỉ I – VII', role: 'Trung tâm đô thị – thương cảng quốc tế của vương quốc Phù Nam.' },
    ],
    historicalSources: [
      {
        title: 'Bia Võ Cạnh (Khánh Hòa)',
        quote: 'Văn bia khắc bằng chữ Phạn có niên đại khoảng thế kỉ III – IV, là một trong những văn bia cổ nhất khu vực Đông Nam Á.',
        origin: 'Bảo tàng Lịch sử Quốc gia Việt Nam',
        question: 'Bia Võ Cạnh chứng minh điều gì về văn minh miền Trung – Nam Bộ đầu Công nguyên?',
        guideAnswer: 'Chứng minh cư dân cổ đã sớm tiếp thu chữ viết và giao lưu văn hóa sâu rộng với Ấn Độ từ những thế kỉ đầu Công nguyên.',
      },
    ],
    visualCaption: 'Thánh địa Mỹ Sơn (Chăm-pa) và di vật vàng Óc Eo (Phù Nam) phản ánh sự đa dạng văn minh cổ trên đất nước Việt Nam.',
    mapFocus: { region: 'vietnam', center: [108.12, 15.76], zoom: 6, label: 'Thánh địa Mỹ Sơn & Di chỉ Óc Eo', description: 'Hai trung tâm văn minh rực rỡ miền Trung và Nam Bộ.' },
    timelineIds: ['tl-400-myson'],
    activity2D: {
      id: 'act2d-ls10-b11',
      type: 'period_comparison',
      title: 'So sánh văn minh Chăm-pa và văn minh Phù Nam',
      instruction: 'Ghép đúng đặc điểm với văn minh Chăm-pa hoặc văn minh Phù Nam.',
      items: [
        { id: 'cp1', label: 'Hình thành trên nền tảng văn hóa Sa Huỳnh (miền Trung)', matchTarget: 'Văn minh Chăm-pa' },
        { id: 'cp2', label: 'Gắn với văn hóa Óc Eo và mạng lưới kênh rạch Nam Bộ', matchTarget: 'Văn minh Phù Nam' },
        { id: 'cp3', label: 'Kiến trúc đền tháp gạch nung ở Thánh địa Mỹ Sơn', matchTarget: 'Văn minh Chăm-pa' },
        { id: 'cp4', label: 'Thương cảng quốc tế giao lưu tới tận đế quốc La Mã', matchTarget: 'Văn minh Phù Nam' },
      ],
      explanation: 'Văn Lang – Âu Lạc, Chăm-pa và Phù Nam tạo nên ba trung tâm văn minh cổ đặc sắc trên lãnh thổ Việt Nam.',
    },
    scene3DId: 'scene-my-son',
    interactiveQuestions: [
      {
        id: 'iq-10-11-1',
        question: 'Nền văn hóa khảo cổ nào là cơ sở trực tiếp hình thành văn minh Phù Nam?',
        options: ['Văn hóa Óc Eo', 'Văn hóa Đông Sơn', 'Văn hóa Sa Huỳnh', 'Văn hóa Hòa Bình'],
        correctIndex: 0,
        explanation: 'Văn hóa Óc Eo (An Giang và đồng bằng sông Cửu Long) là minh chứng khảo cổ trực tiếp của văn minh Phù Nam.',
      },
    ],
    mindMap: {
      id: 'mm-10-11',
      label: 'Văn minh Chăm-pa & Phù Nam',
      children: [
        { id: 'mm-10-11-a', label: 'Chăm-pa (TK II – XV)', children: [{ id: 'mm-10-11-a1', label: 'Sa Huỳnh, Chữ Chăm cổ, Mỹ Sơn' }] },
        { id: 'mm-10-11-b', label: 'Phù Nam (TK I – VII)', children: [{ id: 'mm-10-11-b1', label: 'Óc Eo, Thương mại biển, Tượng Phật gỗ' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-11-1', category: 'dia_danh', grade: 10, lessonId: 'ls10-b11', front: 'Thánh địa Mỹ Sơn được UNESCO ghi danh Di sản văn hóa thế giới năm nào?', back: 'Năm 1999.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b12',
    grade: 10,
    themeNumber: 6,
    themeTitle: 'Chủ đề 6: Một số nền văn minh trên đất nước Việt Nam (trước năm 1858)',
    lessonNumber: 12,
    title: 'Bài 12: Văn minh Đại Việt',
    textbookRef: BOOK_10,
    objectives: [
      'Giải thích được khái niệm, cơ sở hình thành và tiến trình phát triển của văn minh Đại Việt (thế kỉ X – giữa thế kỉ XIX).',
      'Trình bày được thành tựu tiêu biểu về chính trị, pháp luật, kinh tế, tư tưởng, giáo dục, văn học, khoa học – kĩ thuật và nghệ thuật.',
    ],
    learningOutcomes: [
      'Phân tích được bước phát triển vượt bậc về luật pháp (Hình thư, Quốc triều hình luật, Hoàng Việt luật lệ), giáo dục (Văn Miếu – Quốc Tử Giám) và chữ Nôm.',
      'Đánh giá được ưu điểm, hạn chế và vị trí của văn minh Đại Việt trong lịch sử dân tộc.',
    ],
    keyKnowledge: [
      {
        heading: '1. Khái niệm và cơ sở hình thành',
        points: [
          'Văn minh Đại Việt tồn tại và phát triển gắn với chính quyền độc lập từ thế kỉ X (Ngô – Đinh – Tiền Lê – Lý – Trần – Hồ – Lê sơ – Mạc – Lê trung hưng – Tây Sơn – Nguyễn) đến năm 1858.',
          'Kế thừa văn minh Văn Lang – Âu Lạc, bảo vệ vững chắc độc lập dân tộc và tiếp thu chọn lọc tinh hoa văn minh Trung Hoa, Ấn Độ và phương Tây.',
        ],
      },
      {
        heading: '2. Các thành tựu tiêu biểu',
        points: [
          'Chính trị – Pháp luật: xây dựng nhà nước quân chủ chuyên chế trung ương tập quyền hoàn chỉnh thời Lê sơ; các bộ luật thành văn tiêu biểu: Hình thư (Lý), Quốc triều hình luật/Luật Hồng Đức (Lê sơ), Hoàng Việt luật lệ (Nguyễn).',
          'Kinh tế: đắp đê trị thủy (đê Đỉnh Nhĩ), khẩn hoang; thủ công nghiệp phát triển (gốm Chu Đậu, Bát Tràng, đúc súng thần công); đô thị thương cảng Thăng Long, Phố Hiến, Hội An.',
          'Giáo dục – Khoa cử: lập Văn Miếu (1070), Quốc Tử Giám (1076), dựng bia Tiến sĩ (1484).',
          'Chữ viết – Văn học – Sử học: sáng tạo chữ Nôm, tiếp nhận chữ Quốc ngữ (TK XVII); kiệt tác Bình Ngô đại cáo (Nguyễn Trãi), Truyện Kiều (Nguyễn Du); Đại Việt sử kí toàn thư; bản đồ Hồng Đức; y học Tuệ Tĩnh, Hải Thượng Lãn Ông.',
          'Kiến trúc: Hoàng thành Thăng Long, Chùa Một Cột, Thành nhà Hồ, Kinh thành Huế.',
        ],
        highlight: 'Văn minh Đại Việt phát triển rực rỡ, khẳng định bản lĩnh độc lập tự chủ và sức sáng tạo bền bỉ của dân tộc Việt Nam.',
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Lý Thái Tổ (Lý Công Uẩn)', time: '1010', role: 'Ban Chiếu dời đô từ Hoa Lư về Thăng Long, mở kỉ nguyên phát triển rực rỡ của Đại Việt.' },
      { name: 'Nguyễn Trãi', time: '1380 – 1442', role: 'Anh hùng dân tộc, Danh nhân văn hóa thế giới, tác giả Bình Ngô đại cáo, Dư địa chí.' },
      { name: 'Hải Thượng Lãn Ông Lê Hữu Trác', time: '1720 – 1791', role: 'Đại danh y tác giả bộ Hải Thượng y tông tâm lĩnh.' },
    ],
    historicalSources: [
      {
        title: 'Văn bia Tiến sĩ khoa Nhâm Tuất 1442 (Thân Nhân Trung, dựng năm 1484)',
        quote: 'Hiền tài là nguyên khí của quốc gia, nguyên khí thịnh thì thế nước mạnh mà hưng thịnh, nguyên khí suy thì thế nước yếu mà thấp hèn.',
        origin: 'Bia Tiến sĩ tại Văn Miếu – Quốc Tử Giám (Hà Nội), Di sản Tư liệu Thế giới UNESCO',
        question: 'Câu khắc trên bia Tiến sĩ phản ánh chính sách gì của nhà nước Đại Việt?',
        guideAnswer: 'Phản ánh truyền thống trọng hiền tài, đề cao giáo dục và khoa cử công khai làm nền tảng trị quốc.',
      },
    ],
    visualCaption: 'Hoàng thành Thăng Long và Văn Miếu – Quốc Tử Giám là hai biểu tượng tiêu biểu của văn minh Đại Việt.',
    mapFocus: { region: 'vietnam', center: [105.84, 21.03], zoom: 7, label: 'Thăng Long – Phố Hiến – Hội An – Phú Xuân', description: 'Các trung tâm chính trị, văn hóa và thương mại lớn của Đại Việt.' },
    timelineIds: ['tl-1010-thanglong', 'tl-1076-qtg', 'tl-1484-biatiensi'],
    activity2D: {
      id: 'act2d-ls10-b12',
      type: 'event_date_match',
      title: 'Ghép thành tựu văn minh Đại Việt với triều đại',
      instruction: 'Ghép đúng công trình/bộ luật với triều đại khởi dựng.',
      items: [
        { id: 'dv1', label: 'Chiếu dời đô (1010), Văn Miếu – Quốc Tử Giám, bộ luật Hình thư', matchTarget: 'Nhà Lý' },
        { id: 'dv2', label: 'Đại Việt sử kí (Lê Văn Hưu), Thiền phái Trúc Lâm', matchTarget: 'Nhà Trần' },
        { id: 'dv3', label: 'Quốc triều hình luật (Luật Hồng Đức), dựng Bia Tiến sĩ (1484)', matchTarget: 'Nhà Lê sơ' },
        { id: 'dv4', label: 'Hoàng Việt luật lệ, Quần thể Kinh thành Huế, Đại Nam thực lục', matchTarget: 'Nhà Nguyễn' },
      ],
      explanation: 'Mỗi triều đại Đại Việt đều đóng góp những thành tựu đặc sắc làm giàu kho tàng văn minh dân tộc.',
    },
    scene3DId: 'scene-van-mieu',
    interactiveQuestions: [
      {
        id: 'iq-10-12-1',
        question: 'Bộ luật nào của thời Lê sơ được đánh giá là tiến bộ bậc nhất trong lịch sử pháp luật phong kiến Việt Nam (có điều khoản bảo vệ quyền lợi phụ nữ)?',
        options: ['Quốc triều hình luật (Luật Hồng Đức)', 'Hình thư', 'Hình luật thời Trần', 'Hoàng Việt luật lệ'],
        correctIndex: 0,
        explanation: 'Quốc triều hình luật thời Lê sơ nổi bật với tính dân tộc, quy định bảo vệ lãnh thổ và quyền thừa kế của phụ nữ.',
      },
    ],
    mindMap: {
      id: 'mm-10-12',
      label: 'Văn minh Đại Việt (TK X – XIX)',
      children: [
        { id: 'mm-10-12-a', label: 'Chính trị & Luật pháp', children: [{ id: 'mm-10-12-a1', label: 'Hình thư, Luật Hồng Đức, Hoàng Việt luật lệ' }] },
        { id: 'mm-10-12-b', label: 'Giáo dục & Chữ viết', children: [{ id: 'mm-10-12-b1', label: 'Quốc Tử Giám (1076), Bia Tiến sĩ, Chữ Nôm' }] },
        { id: 'mm-10-12-c', label: 'Khoa học & Kiến trúc', children: [{ id: 'mm-10-12-c1', label: 'Thăng Long, Cố đô Huế, Sử kí, Y học' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-12-1', category: 'nien_dai', grade: 10, lessonId: 'ls10-b12', front: 'Văn Miếu và Quốc Tử Giám được xây dựng vào những năm nào?', back: 'Văn Miếu năm 1070; Quốc Tử Giám năm 1076 dưới triều Lý.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10, 'Hồ sơ Di sản Tư liệu Thế giới 82 Bia Tiến sĩ Văn Miếu – Quốc Tử Giám.'],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b13',
    grade: 10,
    themeNumber: 7,
    themeTitle: 'Chủ đề 7: Cộng đồng các dân tộc Việt Nam',
    lessonNumber: 13,
    title: 'Bài 13: Đời sống vật chất và tinh thần của cộng đồng các dân tộc Việt Nam',
    textbookRef: BOOK_10,
    objectives: [
      'Trình bày được thành phần dân tộc theo ngữ hệ và sự phân bố của 54 dân tộc anh em tại Việt Nam.',
      'Nêu được nét đặc sắc trong đời sống vật chất và tinh thần của cộng đồng các dân tộc Việt Nam.',
    ],
    learningOutcomes: [
      'Kể tên được 5 ngữ hệ của 54 dân tộc Việt Nam (Nam Á, Thái – Ka-đai, H’Mông – Dao, Nam Đảo, Hán – Tạng).',
      'Trân trọng sự đa dạng văn hóa (nhà ở, trang phục, lễ hội, cồng chiêng, hát Then, đờn ca tài tử) và ý thức bình đẳng, tôn trọng giữa các dân tộc.',
    ],
    keyKnowledge: [
      {
        heading: '1. Thành phần dân tộc theo ngữ hệ',
        points: [
          'Cộng đồng dân tộc Việt Nam gồm 54 dân tộc anh em thuộc 5 ngữ hệ (8 nhóm ngôn ngữ): Nam Á (Việt – Mường, Môn – Khơ-me), Thái – Ka-đai, H’Mông – Dao, Nam Đảo (Gia-rai, Ê-đê, Chăm...) và Hán – Tạng.',
          'Các dân tộc cư trú xen kẽ rộng khắp từ đồng bằng, trung du, miền núi đến ven biển và hải đảo.',
        ],
      },
      {
        heading: '2. Đời sống vật chất và tinh thần đa dạng',
        points: [
          'Kinh tế truyền thống: trồng lúa nước ở đồng bằng, ruộng bậc thang ở miền núi, nương rẫy, đánh bắt thủy sản và nghề thủ công truyền thống (dệt thổ cẩm, gốm, mây tre).',
          'Văn hóa tinh thần phong phú: Không gian văn hóa Cồng chiêng Tây Nguyên, Thực hành Then (Tày – Nùng – Thái), Nghệ thuật Xòe Thái, Dân ca Quan họ, Đờn ca tài tử Nam Bộ.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Không gian văn hóa Cồng chiêng Tây Nguyên', time: '2005', role: 'Được UNESCO ghi danh là Di sản văn hóa phi vật thể đại diện của nhân loại.' },
      { name: 'Nghệ thuật Xòe Thái', time: '2021', role: 'Di sản văn hóa phi vật thể đại diện của nhân loại biểu tượng cho tình đoàn kết vùng Tây Bắc.' },
    ],
    historicalSources: [
      {
        title: 'Hiến pháp nước Cộng hòa xã hội chủ nghĩa Việt Nam (2013 – Điều 5)',
        quote: 'Nước Cộng hòa xã hội chủ nghĩa Việt Nam là quốc gia thống nhất của các dân tộc cùng sinh sống trên đất nước Việt Nam. Các dân tộc bình đẳng, đoàn kết, tôn trọng và giúp nhau cùng phát triển.',
        origin: 'Hiến pháp nước CHXHCN Việt Nam năm 2013',
        question: 'Nguyên tắc cơ bản trong quan hệ giữa 54 dân tộc Việt Nam là gì?',
        guideAnswer: 'Bình đẳng, đoàn kết, tôn trọng bản sắc văn hóa và giúp nhau cùng phát triển bền vững.',
      },
    ],
    visualCaption: '54 dân tộc anh em tạo nên bức tranh văn hóa Việt Nam thống nhất trong đa dạng.',
    mapFocus: { region: 'vietnam', center: [106.5, 16.0], zoom: 5, label: 'Không gian văn hóa 54 dân tộc Việt Nam', description: 'Từ Tây Bắc, Đông Bắc, Đồng bằng sông Hồng, Trường Sơn – Tây Nguyên đến Đồng bằng sông Cửu Long.' },
    timelineIds: ['tl-1993-hue'],
    activity2D: {
      id: 'act2d-ls10-b13',
      type: 'event_date_match',
      title: 'Ghép di sản văn hóa phi vật thể với vùng miền',
      instruction: 'Ghép mỗi loại hình văn hóa truyền thống với vùng văn hóa tiêu biểu.',
      items: [
        { id: 'dt1', label: 'Nghệ thuật Xòe Thái & Ruộng bậc thang', matchTarget: 'Tây Bắc' },
        { id: 'dt2', label: 'Không gian văn hóa Cồng chiêng', matchTarget: 'Tây Nguyên' },
        { id: 'dt3', label: 'Dân ca Quan họ Bắc Ninh', matchTarget: 'Đồng bằng sông Hồng' },
        { id: 'dt4', label: 'Đờn ca tài tử', matchTarget: 'Nam Bộ' },
      ],
      explanation: 'Mỗi vùng miền, dân tộc đóng góp một sắc thái riêng làm nên bản sắc chung của văn hóa Việt Nam.',
    },
    scene3DId: 'scene-dong-son',
    interactiveQuestions: [
      {
        id: 'iq-10-13-1',
        question: '54 dân tộc tại Việt Nam được phân chia thành bao nhiêu ngữ hệ?',
        options: ['5 ngữ hệ', '2 ngữ hệ', '3 ngữ hệ', '10 ngữ hệ'],
        correctIndex: 0,
        explanation: 'Gồm 5 ngữ hệ: Nam Á, Thái – Ka-đai, H’Mông – Dao, Nam Đảo và Hán – Tạng.',
      },
    ],
    mindMap: {
      id: 'mm-10-13',
      label: '54 dân tộc Việt Nam',
      children: [
        { id: 'mm-10-13-a', label: '5 Ngữ hệ', children: [{ id: 'mm-10-13-a1', label: 'Nam Á, Thái – Ka-đai, H’Mông – Dao, Nam Đảo, Hán – Tạng' }] },
        { id: 'mm-10-13-b', label: 'Văn hóa đặc sắc', children: [{ id: 'mm-10-13-b1', label: 'Cồng chiêng, Xòe Thái, Thực hành Then, Quan họ, Đờn ca tài tử' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-13-1', category: 'khai_niem', grade: 10, lessonId: 'ls10-b13', front: '5 ngữ hệ của cộng đồng 54 dân tộc Việt Nam gồm?', back: 'Nam Á, Thái – Ka-đai, H’Mông – Dao, Nam Đảo, Hán – Tạng.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-b14',
    grade: 10,
    themeNumber: 7,
    themeTitle: 'Chủ đề 7: Cộng đồng các dân tộc Việt Nam',
    lessonNumber: 14,
    title: 'Bài 14: Khối đại đoàn kết dân tộc trong lịch sử Việt Nam',
    textbookRef: BOOK_10,
    objectives: [
      'Phân tích được cơ sở hình thành và vai trò của khối đại đoàn kết dân tộc trong sự nghiệp dựng nước và giữ nước.',
      'Trình bày được chính sách dân tộc nhất quán của Đảng và Nhà nước Việt Nam hiện nay.',
    ],
    learningOutcomes: [
      'Nêu được vai trò quyết định của đại đoàn kết dân tộc qua các cuộc kháng chiến và xây dựng đất nước.',
      'Giải thích được nguyên tắc "Bình đẳng, đoàn kết, tôn trọng và giúp nhau cùng phát triển" trong chính sách dân tộc.',
    ],
    keyKnowledge: [
      {
        heading: '1. Sự hình thành và vai trò của khối đại đoàn kết dân tộc',
        points: [
          'Hình thành từ truyền thống yêu nước, nhu cầu trị thủy phát triển kinh tế và chống ngoại xâm bảo vệ Tổ quốc (huyền thoại Lạc Long Quân – Âu Cơ cùng chung bọc trăm trứng).',
          'Từ khi Đảng Cộng sản Việt Nam ra đời (1930), khối đại đoàn kết được tổ chức chặt chẽ thông qua các mặt trận (Mặt trận Việt Minh, Mặt trận Liên Việt, Mặt trận Tổ quốc Việt Nam).',
        ],
      },
      {
        heading: '2. Chính sách dân tộc của Đảng và Nhà nước hiện nay',
        points: [
          'Phát triển toàn diện kinh tế – xã hội vùng đồng bào dân tộc thiểu số và miền núi (hạ tầng giao thông, điện lưới, trường nội trú, y tế, bảo tồn tiếng nói và chữ viết).',
          'Kiên quyết đấu tranh chống mọi âm mưu chia rẽ khối đại đoàn kết toàn dân tộc.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Mặt trận Việt Minh', time: '19/05/1941', role: 'Tập hợp rộng rãi mọi tầng lớp, dân tộc làm nên thắng lợi Cách mạng tháng Tám 1945.' },
    ],
    historicalSources: [
      {
        title: 'Lời dạy của Chủ tịch Hồ Chí Minh về Đại đoàn kết',
        quote: 'Đoàn kết, đoàn kết, đại đoàn kết. Thành công, thành công, đại thành công.',
        origin: 'Hồ Chí Minh toàn tập',
        question: 'Vì sao đại đoàn kết dân tộc là nhân tố hàng đầu quyết định mọi thắng lợi của cách mạng Việt Nam?',
        guideAnswer: 'Vì đại đoàn kết tập hợp sức mạnh tổng hợp của toàn thể 54 dân tộc, phát huy nội lực vượt qua mọi thử thách lịch sử.',
      },
    ],
    visualCaption: 'Truyền thống đại đoàn kết toàn dân tộc là cội nguồn sức mạnh qua hàng nghìn năm lịch sử.',
    mapFocus: { region: 'vietnam', center: [105.8, 21.0], zoom: 5, label: 'Lãnh thổ thống nhất Việt Nam', description: '54 dân tộc chung sống, bảo vệ biên giới và biển đảo Tổ quốc.' },
    timelineIds: ['tl-1945-cmtt'],
    activity2D: {
      id: 'act2d-ls10-b14',
      type: 'cause_effect_diagram',
      title: 'Sơ đồ cơ sở – vai trò khối đại đoàn kết dân tộc',
      instruction: 'Ghép các thành tố đúng vào chuỗi nhân quả lịch sử.',
      items: [
        { id: 'dk1', label: 'Truyền thống đồng bào, chung trị thủy và chống giặc ngoại xâm', matchTarget: 'Cơ sở hình thành' },
        { id: 'dk2', label: 'Tạo sức mạnh tổng hợp thắng mọi cuộc chiến tranh xâm lược', matchTarget: 'Vai trò trong giữ nước' },
        { id: 'dk3', label: 'Bình đẳng, đoàn kết, tôn trọng, giúp nhau phát triển', matchTarget: 'Nguyên tắc chính sách hiện nay' },
      ],
      explanation: 'Đại đoàn kết dân tộc là đường lối chiến lược xuyên suốt của cách mạng Việt Nam.',
    },
    scene3DId: 'scene-ho-chi-minh',
    interactiveQuestions: [
      {
        id: 'iq-10-14-1',
        question: 'Tổ chức mặt trận nào được thành lập ngày 19/5/1941 nhằm tập hợp khối đại đoàn kết toàn dân tiến tới Tổng khởi nghĩa tháng Tám 1945?',
        options: ['Mặt trận Việt Minh', 'Hội Liên hiệp thuộc địa', 'Đông Dương Đại hội', 'Mặt trận Liên Việt'],
        correctIndex: 0,
        explanation: 'Mặt trận Việt Nam Độc lập Đồng minh (Việt Minh) thành lập ngày 19/5/1941 tại Hội nghị Trung ương 8.',
      },
    ],
    mindMap: {
      id: 'mm-10-14',
      label: 'Khối đại đoàn kết dân tộc',
      children: [
        { id: 'mm-10-14-a', label: 'Vai trò lịch sử', children: [{ id: 'mm-10-14-a1', label: 'Dựng nước, giữ nước, phát triển đất nước' }] },
        { id: 'mm-10-14-b', label: 'Chính sách hiện nay', children: [{ id: 'mm-10-14-b1', label: 'Bình đẳng – Đoàn kết – Tôn trọng – Giúp nhau phát triển' }] },
      ],
    },
    flashcards: [
      { id: 'fc-10-14-1', category: 'y_nghia', grade: 10, lessonId: 'ls10-b14', front: 'Bốn nguyên tắc trong chính sách dân tộc của Nhà nước Việt Nam?', back: 'Bình đẳng, đoàn kết, tôn trọng và giúp nhau cùng phát triển.', sourceRef: BOOK_10 },
    ],
    references: [BOOK_10],
    verificationStatus: 'verified',
  },
  // Chuyên đề học tập Lịch sử 10
  {
    id: 'ls10-cd1',
    grade: 10,
    isTopicSpecial: true,
    themeNumber: 8,
    themeTitle: 'Chuyên đề học tập Lịch sử 10',
    lessonNumber: 1,
    title: 'Chuyên đề 1: Các lĩnh vực của sử học',
    textbookRef: TOPIC_10,
    objectives: [
      'Hiểu được tính đa ngành của sử học hiện đại: thông sử, lịch sử chuyên ngành (kinh tế, văn hóa, quân sự, ngoại giao, khoa học – kĩ thuật).',
      'Vận dụng được kiến thức chuyên ngành để lập kế hoạch tìm hiểu một vấn đề lịch sử địa phương.',
    ],
    learningOutcomes: [
      'Phân biệt được thông sử và lịch sử theo lĩnh vực chuyên ngành.',
      'Trình bày được mối quan hệ liên ngành giữa sử học với khảo cổ học, dân tộc học, địa lí học và công nghệ số.',
    ],
    keyKnowledge: [
      {
        heading: '1. Thông sử và lịch sử chuyên ngành',
        points: [
          'Thông sử trình bày toàn diện quá trình phát triển của một quốc gia, khu vực hay thế giới qua các thời kì.',
          'Lịch sử chuyên ngành đi sâu vào từng lĩnh vực cụ thể: lịch sử kinh tế, lịch sử chính trị, lịch sử văn hóa, lịch sử quân sự, lịch sử ngoại giao, lịch sử tư tưởng.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Phan Huy Chú', time: '1782 – 1840', role: 'Tác giả "Lịch triều hiến chương loại chí" – bộ bách khoa toàn thư phân loại theo lĩnh vực đầu tiên của Việt Nam.' },
    ],
    historicalSources: [
      {
        title: 'Lịch triều hiến chương loại chí (Phan Huy Chú, 1821)',
        quote: 'Chia làm 10 chí: Dư địa chí, Nhân vật chí, Quan chức chí, Lễ nghi chí, Khoa mục chí, Quốc dụng chí, Hình luật chí, Binh chế chí, Văn tịch chí, Bang giao chí.',
        origin: 'Phan Huy Chú biên soạn năm 1809 – 1819',
        question: 'Cách phân loại 10 chí của Phan Huy Chú cho thấy tư duy sử học gì?',
        guideAnswer: 'Thể hiện tư duy nghiên cứu chuyên ngành hệ thống từ rất sớm trong sử học Việt Nam.',
      },
    ],
    visualCaption: 'Sử học hiện đại kết hợp liên ngành với khảo cổ học, địa lí lịch sử và bảo tàng số.',
    mapFocus: { region: 'vietnam', center: [105.85, 21.03], zoom: 6, label: 'Trung tâm nghiên cứu sử học', description: 'Khảo cổ học, lưu trữ và bảo tàng số tại Việt Nam.' },
    timelineIds: ['tl-1272-dvsk'],
    activity2D: {
      id: 'act2d-ls10-cd1',
      type: 'event_date_match',
      title: 'Phân loại công trình theo lĩnh vực sử học',
      instruction: 'Ghép tên công trình với chuyên ngành sử học tương ứng.',
      items: [
        { id: 'cd1-1', label: 'Nghiên cứu chiến thuật cọc ngầm Bạch Đằng', matchTarget: 'Lịch sử quân sự' },
        { id: 'cd1-2', label: 'Nghiên cứu thương cảng Hội An thế kỉ XVII', matchTarget: 'Lịch sử kinh tế' },
        { id: 'cd1-3', label: 'Nghiên cứu Hiệp định Pa-ri năm 1973', matchTarget: 'Lịch sử ngoại giao' },
      ],
      explanation: 'Mỗi chuyên ngành sử học cung cấp lăng kính sâu sắc để hiểu trọn vẹn quá khứ.',
    },
    scene3DId: 'scene-thang-long',
    interactiveQuestions: [
      {
        id: 'iq-10-cd1-1',
        question: 'Tác phẩm nào của Phan Huy Chú được xem là bộ bách khoa toàn thư phân loại theo lĩnh vực tiêu biểu của Việt Nam thế kỉ XIX?',
        options: ['Lịch triều hiến chương loại chí', 'Đại Việt thông sử', 'Việt sử lược', 'Phủ biên tạp lục'],
        correctIndex: 0,
        explanation: 'Lịch triều hiến chương loại chí gồm 49 quyển chia 10 chí chuyên biệt.',
      },
    ],
    mindMap: { id: 'mm-10-cd1', label: 'Các lĩnh vực của sử học', children: [{ id: 'mm-10-cd1-a', label: 'Thông sử & Lịch sử chuyên ngành' }, { id: 'mm-10-cd1-b', label: 'Liên ngành: Khảo cổ, Địa lí, GIS, Số hóa 3D' }] },
    flashcards: [{ id: 'fc-10-cd1-1', category: 'nhan_vat', grade: 10, lessonId: 'ls10-cd1', front: 'Tác giả bộ "Lịch triều hiến chương loại chí" là ai?', back: 'Nhà sử học Phan Huy Chú (1782 – 1840).', sourceRef: TOPIC_10 }],
    references: [TOPIC_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-cd2',
    grade: 10,
    isTopicSpecial: true,
    themeNumber: 8,
    themeTitle: 'Chuyên đề học tập Lịch sử 10',
    lessonNumber: 2,
    title: 'Chuyên đề 2: Bảo tồn và phát huy giá trị di sản văn hóa ở Việt Nam',
    textbookRef: TOPIC_10,
    objectives: [
      'Nắm được hệ thống phân loại di sản văn hóa Việt Nam và tiêu chí ghi danh UNESCO.',
      'Đề xuất được giải pháp thiết thực để học sinh tham gia bảo vệ và quảng bá di sản địa phương.',
    ],
    learningOutcomes: [
      'Trình bày được nguyên tắc bảo tồn tính nguyên gốc (yếu tố gốc cấu thành di tích) và phát huy giá trị di sản trong phát triển bền vững.',
    ],
    keyKnowledge: [
      {
        heading: 'Nguyên tắc bảo tồn và phát huy di sản',
        points: [
          'Tôn trọng tối đa yếu tố gốc cấu thành di tích, tránh "làm mới" làm sai lệch niên đại và giá trị thẩm mĩ lịch sử.',
          'Kết hợp bảo tồn vật thể, trao truyền nghệ nhân phi vật thể và số hóa tư liệu 3D để lan tỏa tới thế hệ trẻ.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Phố cổ Hội An', time: '1999', role: 'Hình mẫu tiêu biểu về bảo tồn đô thị cổ gắn với cộng đồng cư dân.' },
    ],
    historicalSources: [
      {
        title: 'Công ước Di sản Thế giới 1972 (UNESCO)',
        quote: 'Việc xuống cấp hay biến mất của bất kì bộ phận nào thuộc di sản văn hóa hay thiên nhiên đều là sự tổn thất đáng tiếc đối với di sản của toàn nhân loại.',
        origin: 'UNESCO, Pa-ri, 1972',
        question: 'Tại sao cần giữ gìn "yếu tố gốc" khi trùng tu di tích?',
        guideAnswer: 'Vì yếu tố gốc chứa đựng giá trị xác thực về niên đại, vật liệu và dấu ấn lịch sử không thể thay thế.',
      },
    ],
    visualCaption: 'Bảo tồn di sản gắn liền với nghiên cứu khảo cổ, cộng đồng địa phương và số hóa.',
    mapFocus: { region: 'vietnam', center: [108.33, 15.88], zoom: 7, label: 'Đô thị cổ Hội An', description: 'Di sản Văn hóa Thế giới tiêu biểu cho mô hình bảo tồn di sản sống.' },
    timelineIds: ['tl-1993-hue', 'tl-2010-thanglong'],
    activity2D: {
      id: 'act2d-ls10-cd2',
      type: 'cause_effect_diagram',
      title: 'Giải pháp bảo tồn di sản bền vững',
      instruction: 'Ghép nhóm giải pháp với đối tượng di sản phù hợp.',
      items: [
        { id: 'cd2-1', label: 'Trùng tu tôn trọng vật liệu gốc & quét 3D', matchTarget: 'Di sản kiến trúc vật thể' },
        { id: 'cd2-2', label: 'Đãi ngộ nghệ nhân & truyền dạy trong cộng đồng', matchTarget: 'Di sản văn hóa phi vật thể' },
        { id: 'cd2-3', label: 'Bảo vệ hệ sinh thái & kiểm soát sức tải khách du lịch', matchTarget: 'Di sản thiên nhiên' },
      ],
      explanation: 'Mỗi loại hình di sản đòi hỏi phương pháp bảo tồn khoa học tương ứng.',
    },
    scene3DId: 'scene-hue',
    interactiveQuestions: [
      {
        id: 'iq-10-cd2-1',
        question: 'Nguyên tắc quan trọng hàng đầu trong trùng tu di tích lịch sử – văn hóa là gì?',
        options: ['Bảo vệ tối đa yếu tố gốc cấu thành di tích', 'Xây mới hoàn toàn bằng vật liệu hiện đại cho đẹp', 'Thay đổi kiến trúc theo thị hiếu du khách', 'Đóng cửa hoàn toàn không cho nghiên cứu'],
        correctIndex: 0,
        explanation: 'Giữ gìn yếu tố gốc bảo đảm tính xác thực và giá trị lịch sử lâu dài của di tích.',
      },
    ],
    mindMap: { id: 'mm-10-cd2', label: 'Bảo tồn Di sản Việt Nam', children: [{ id: 'mm-10-cd2-a', label: 'Giữ yếu tố gốc' }, { id: 'mm-10-cd2-b', label: 'Số hóa 3D & Giáo dục di sản' }] },
    flashcards: [{ id: 'fc-10-cd2-1', category: 'khai_niem', grade: 10, lessonId: 'ls10-cd2', front: 'Công ước bảo vệ di sản văn hóa và thiên nhiên thế giới của UNESCO ban hành năm nào?', back: 'Năm 1972.', sourceRef: TOPIC_10 }],
    references: [TOPIC_10],
    verificationStatus: 'verified',
  },
  {
    id: 'ls10-cd3',
    grade: 10,
    isTopicSpecial: true,
    themeNumber: 8,
    themeTitle: 'Chuyên đề học tập Lịch sử 10',
    lessonNumber: 3,
    title: 'Chuyên đề 3: Nhà nước và pháp luật Việt Nam trong lịch sử',
    textbookRef: TOPIC_10,
    objectives: [
      'Khái quát được sự phát triển của nhà nước và pháp luật Việt Nam từ thời cổ đại đến Hiến pháp năm 2013.',
      'Phân tích được giá trị lịch sử của bản Hiến pháp đầu tiên năm 1946.',
    ],
    learningOutcomes: [
      'Nêu được những mốc lớn: Nhà nước Văn Lang – Âu Lạc, Nhà nước quân chủ Đại Việt (Hình thư, Luật Hồng Đức), Nhà nước Việt Nam Dân chủ Cộng hòa và Hiến pháp 1946.',
    ],
    keyKnowledge: [
      {
        heading: 'Tiến trình nhà nước và pháp luật Việt Nam',
        points: [
          'Thời quân chủ: Hình thư (1042, nhà Lý), Quốc triều hình luật (nhà Lê sơ), Hoàng Việt luật lệ (nhà Nguyễn).',
          'Thời hiện đại: Nhà nước Việt Nam Dân chủ Cộng hòa (1945) và 5 bản Hiến pháp: 1946, 1959, 1980, 1992, 2013 – xây dựng Nhà nước pháp quyền XHCN của nhân dân, do nhân dân, vì nhân dân.',
        ],
      },
    ],
    keyFiguresAndEvents: [
      { name: 'Hiến pháp năm 1946', time: '09/11/1946', role: 'Bản Hiến pháp đầu tiên của nước Việt Nam Dân chủ Cộng hòa, do Quốc hội khóa I thông qua.' },
    ],
    historicalSources: [
      {
        title: 'Hiến pháp năm 1946 (Điều 1)',
        quote: 'Nước Việt Nam là một nước dân chủ cộng hòa. Tất cả quyền bính trong nước là của toàn thể nhân dân Việt Nam, không phân biệt nòi giống, gái trai, giàu nghèo, giai cấp, tôn giáo.',
        origin: 'Quốc hội nước Việt Nam Dân chủ Cộng hòa, 09/11/1946',
        question: 'Điều 1 Hiến pháp 1946 khẳng định giá trị nền tảng nào?',
        guideAnswer: 'Khẳng định chủ quyền thuộc về toàn thể nhân dân và quyền bình đẳng dân chủ của mọi công dân.',
      },
    ],
    visualCaption: 'Tiến trình từ bộ luật thành văn thời Lý – Lê đến Hiến pháp dân chủ năm 1946 và Hiến pháp 2013.',
    mapFocus: { region: 'vietnam', center: [105.84, 21.04], zoom: 7, label: 'Nhà hát Lớn & Quảng trường Ba Đình (Hà Nội)', description: 'Nơi Quốc hội khóa I thông qua bản Hiến pháp đầu tiên ngày 09/11/1946.' },
    timelineIds: ['tl-1945-cmtt'],
    activity2D: {
      id: 'act2d-ls10-cd3',
      type: 'timeline_sort',
      title: 'Sắp xếp các mốc pháp luật Việt Nam',
      instruction: 'Sắp xếp các văn bản pháp luật theo thứ tự thời gian ban hành.',
      items: [
        { id: 'pl1', label: 'Bộ luật Hình thư (1042 – nhà Lý)', order: 1 },
        { id: 'pl2', label: 'Quốc triều hình luật (thế kỉ XV – nhà Lê sơ)', order: 2 },
        { id: 'pl3', label: 'Hoàng Việt luật lệ (1815 – nhà Nguyễn)', order: 3 },
        { id: 'pl4', label: 'Hiến pháp đầu tiên nước VNDCCH (09/11/1946)', order: 4 },
      ],
      explanation: 'Lịch sử pháp luật Việt Nam thể hiện bước chuyển từ pháp luật quân chủ sang Nhà nước pháp quyền của nhân dân.',
    },
    scene3DId: 'scene-thang-long',
    interactiveQuestions: [
      {
        id: 'iq-10-cd3-1',
        question: 'Ngày 09/11 hằng năm được chọn là Ngày Pháp luật Việt Nam gắn liền với sự kiện lịch sử nào?',
        options: ['Quốc hội thông qua bản Hiến pháp đầu tiên ngày 09/11/1946', 'Ban hành bộ luật Hình thư', 'Khởi nghĩa Lam Sơn thắng lợi', 'Ban hành Chiếu dời đô'],
        correctIndex: 0,
        explanation: 'Ngày 09/11/1946, Quốc hội khóa I thông qua Hiến pháp năm 1946 – bản Hiến pháp đầu tiên của nước Việt Nam mới.',
      },
    ],
    mindMap: { id: 'mm-10-cd3', label: 'Nhà nước & Pháp luật Việt Nam', children: [{ id: 'mm-10-cd3-a', label: 'Pháp luật quân chủ (Hình thư, Luật Hồng Đức)' }, { id: 'mm-10-cd3-b', label: 'Hiến pháp 1946 → 2013' }] },
    flashcards: [{ id: 'fc-10-cd3-1', category: 'nien_dai', grade: 10, lessonId: 'ls10-cd3', front: 'Bản Hiến pháp đầu tiên của nước Việt Nam Dân chủ Cộng hòa thông qua ngày nào?', back: 'Ngày 09/11/1946.', sourceRef: TOPIC_10 }],
    references: [TOPIC_10],
    verificationStatus: 'verified',
  },
];

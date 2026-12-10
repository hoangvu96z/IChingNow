import { TET_ARTICLES, TET_CATEGORY } from './tetArticles.js';

export const BLOG_CATEGORIES = [
  { id: 'all', label: 'Tất cả bài viết' },
  TET_CATEGORY,
  { id: 'tu-vi', label: 'Tử Vi Đẩu Số' },
  { id: 'kinh-dich', label: 'Kinh Dịch · Lục Hào' },
  { id: 'tarot', label: 'Tarot & Trực Giác' },
  { id: 'ngu-hanh', label: 'Âm Dương · Ngũ Hành' },
  { id: 'thuc-hanh', label: 'Phương Pháp Thực Hành' },
];

export const BLOG_ARTICLES = [
  ...TET_ARTICLES,
  {
    slug: 'nhap-mon-12-cung-vi-tam-hop-tu-vi',
    title: 'Nhập Môn 12 Cung Vị & Tam Phương Tứ Chính Trong Lá Số Tử Vi',
    subtitle: 'Hiểu đúng bộ khung 12 cung để không rơi vào bẫy xem tách rời từng cung.',
    category: 'tu-vi',
    categoryLabel: 'Tử Vi Đẩu Số',
    level: 'Cơ bản',
    readMinutes: 7,
    publishedAt: '2026-12-01',
    featured: true,
    accentIcon: '🔮',
    relatedAppId: 'tuvi',
    excerpt:
      'Một cung trên lá số Tử Vi không bao giờ đứng một mình: muốn đọc đúng phải soi cả Tam Hợp, Xung Chiếu và Nhị Hợp để thấy dòng khí vận hành thực sự.',
    keyTakeaways: [
      'Cung Mệnh là lõi tính cách và khí chất chủ đạo, nhưng luôn chịu tác động trực tiếp từ Tài Bạch, Quan Lộc và Thiên Di.',
      'Tam Phương (bản cung + 2 cung Tam Hợp) và Tứ Chính (cộng thêm cung Xung Chiếu) tạo thành trục đánh giá cân bằng nhất.',
      'Thân cư ở đâu thì hậu vận (sau 30–35 tuổi) thường dồn tâm sức và chuyển hóa rõ nét ở phương diện đó.',
    ],
    sections: [
      {
        heading: '1. Bản đồ 12 cung là một hệ sinh thái khép kín',
        paragraphs: [
          'Nhiều người mới học Tử Vi thường nhìn ngay vào cung Tài Bạch để hỏi giàu nghèo, hoặc nhìn mỗi cung Quan Lộc để đoán thăng tiến. Thực tế, 12 cung trên địa bàn được liên kết bằng mạng lưới Tam Hợp (tam giác khí), Đối Xung (trục tương tác bên ngoài) và Giáp Cung (hai cung kề bên).',
          'Chẳng hạn bộ Mệnh – Tài – Quan hợp thành tam giác năng lực cốt lõi: Mệnh là tư duy và bản lĩnh, Quan là cách hành động và môi trường công việc, Tài là cách thu giữ và sử dụng thành quả.',
        ],
      },
      {
        heading: '2. Công thức soi Tam Phương Tứ Chính trước khi luận cát hung',
        paragraphs: [
          'Khi xét bất kỳ cung nào (ví dụ cung Quan Lộc năm 2026), bạn nên kiểm tra lần lượt 4 điểm nhìn:',
        ],
        bullets: [
          'Bản cung: Chính tinh miếu/vượng hay hãm địa? Có Tuần, Triệt án ngữ không?',
          'Hai cung Tam Hợp: Có hội được bộ cát tinh (Khoa, Quyền, Lộc, Tả Hữu, Khôi Việt) hay gặp sát tinh (Kình Đà, Không Kiếp, Hỏa Linh)?',
          'Cung Xung Chiếu (cách 6 cung): Cho biết cơ hội từ môi trường ngoài hoặc áp lực đối diện trực tiếp.',
          'Hai cung Giáp: Kiểm tra xem bản cung có bị Kình – Đà, Không – Kiếp hay Kỵ Hình kẹp hai bên không.',
        ],
        callout:
          'Mẹo thực hành: Mở TuViNow, bấm trực tiếp vào bất kỳ cung nào — phần lưới tam giác sẽ sáng cả Tam Phương Tứ Chính giúp bạn luyện phản xạ quan sát hệ thống.',
      },
      {
        heading: '3. Phân biệt tiên thiên (Lá số gốc) và hậu thiên (Hạn năm)',
        paragraphs: [
          'Lá số gốc giống như chiếc xe và địa hình bẩm sinh; Đại Hạn 10 năm giống như tuyến đường cao tốc hay đường đèo bạn đi qua; còn Lưu Niên & Lưu Nguyệt 12 tháng chính là thời tiết từng mùa. Đọc đúng tầng nào thuộc gốc, tầng nào thuộc hạn giúp người học giữ tâm thế chủ động chứ không sa vào định mệnh máy móc.',
        ],
      },
    ],
  },
  {
    slug: 'kinh-dich-luc-hao-64-que-va-hao-dong',
    title: 'Kinh Dịch Là Gì? Nguyên Lý 64 Quẻ Và Vai Trò Của Hào Động',
    subtitle: 'Từ Âm Dương – Tứ Tượng – Bát Quái đến nghệ thuật đọc sự chuyển dịch của hoàn cảnh.',
    category: 'kinh-dich',
    categoryLabel: 'Kinh Dịch · Lục Hào',
    level: 'Cơ bản',
    readMinutes: 6,
    publishedAt: '2026-11-29',
    featured: true,
    accentIcon: '☯️',
    relatedAppId: 'iching',
    excerpt:
      'Kinh Dịch không phải sách bói toán mê tín, mà là mô hình biểu diễn 64 trạng thái biến đổi của tự nhiên và nhân sự, nơi hào động chỉ rõ điểm chuyển mình then chốt.',
    keyTakeaways: [
      'Quẻ Chủ (Bản Quái) mô tả hiện trạng và bối cảnh khởi đầu của vấn đề.',
      'Hào Động là nơi năng lượng đang chuyển hóa mạnh nhất; âm cực hóa dương, dương cực hóa âm.',
      'Quẻ Biến (Chi Quái) cho thấy xu hướng kết cục nếu mọi thứ vận động tự nhiên theo đà hiện tại.',
    ],
    sections: [
      {
        heading: '1. Cấu trúc 6 hào và hai lớp Nội Quái – Ngoại Quái',
        paragraphs: [
          'Mỗi quẻ Dịch gồm 6 hào xếp từ dưới lên trên (hào Sơ ở đáy, hào Thượng ở đỉnh). Ba hào dưới gọi là Nội Quái (biểu trưng cho nội tâm, phía mình, giai đoạn đầu); ba hào trên là Ngoại Quái (môi trường bên ngoài, đối tác, giai đoạn sau).',
          'Nhân 8 quái đơn (Càn, Đoài, Ly, Chấn, Tốn, Khảm, Cấn, Khôn) ở dưới với 8 quái đơn ở trên ta được đúng 64 Quẻ Kép, bao quát trọn vẹn chu kỳ sinh – trưởng – thu – tàng.',
        ],
      },
      {
        heading: '2. Vì sao hào động quan trọng hơn việc đọc lời quẻ chung?',
        paragraphs: [
          'Nếu chỉ đọc Thoán từ của 64 quẻ, câu trả lời thường khá rộng. Khi có 1 hoặc vài hào động (như Lão Dương 9 hoặc Lão Âm 6 khi gieo 3 đồng xu), chính những hào đó tạo ra sự biến đổi từ Quẻ Chủ sang Quẻ Biến.',
        ],
        bullets: [
          'Hào động mang thông điệp trực tiếp về bước ngoặt cần lưu ý lúc này.',
          'Trong Lục Hào Nạp Giáp, hào động còn trực tiếp sinh, khắc hoặc xung hợp với hào Dụng Thần và Nhật Nguyệt kiến.',
          'Khi dùng IChingNow, hãy ghi rõ câu hỏi cụ thể và khung thời gian trước lúc gieo đồng xu.',
        ],
      },
    ],
  },
  {
    slug: 'bo-an-chinh-major-arcana-hanh-trinh-tarot',
    title: 'Bộ Ẩn Chính (Major Arcana): Hành Trình Tự Nhận Thức Từ Lá 0 Đến 21',
    subtitle: 'Đọc Tarot như tấm gương soi tâm lý và bài học trưởng thành qua từng giai đoạn.',
    category: 'tarot',
    categoryLabel: 'Tarot & Trực Giác',
    level: 'Cơ bản',
    readMinutes: 6,
    publishedAt: '2026-11-27',
    featured: true,
    accentIcon: '🃏',
    relatedAppId: 'tarot',
    excerpt:
      '22 lá Ẩn Chính từ The Fool đến The World kể câu chuyện linh hồn đi qua ngây thơ, thử thách, buông bỏ cái tôi và chạm tới sự hợp nhất trọn vẹn.',
    keyTakeaways: [
      'Major Arcana (22 lá) thường báo hiệu bài học lớn hoặc bước ngoặt nhận thức, khác với Minor Arcana (56 lá) phản ánh sự kiện thường nhật.',
      'Ba chặng 7 lá (1–7 Ý thức bản thân, 8–14 Va chạm thực tại, 15–21 Chuyển hóa chiều sâu) giúp nhớ ý nghĩa bài cực nhanh.',
      'Lá ngược không mang nghĩa "xấu tuyệt đối", mà thường chỉ năng lượng đang bị nén bên trong hoặc cần điều chỉnh nhịp độ.',
    ],
    sections: [
      {
        heading: '1. Ba chặng trưởng thành trong 22 lá Ẩn Chính',
        paragraphs: [
          'Thay vì học vẹt từng từ khóa rời rạc, hãy xem The Fool (lá 0) là điểm khởi hành thuần khiết. Từ lá 1 (The Magician) đến lá 7 (The Chariot), con người học cách dùng ý chí, tri thức và kỷ luật để định hình bản thân giữa đời sống.',
          'Từ lá 8 (Strength) đến lá 14 (Temperance) là bài học nội tâm: đối diện giới hạn, tạm dừng (The Hanged Man), khép lại cái cũ (Death) và điều hòa hai thái cực.',
          'Từ lá 15 (The Devil) đến lá 21 (The World) là lúc nhận diện nỗi sợ, phá vỡ ảo tưởng (The Tower), tìm lại ánh sáng hy vọng (The Star) để bước vào vòng tròn viên mãn.',
        ],
      },
      {
        heading: '2. Thực hành rút 1 lá mỗi sáng cùng TarotNow',
        paragraphs: [
          'Mỗi buổi sáng dành 2 phút hít thở chậm và rút 1 lá trên TarotNow với câu hỏi: "Hôm nay mình cần chú ý điều gì trong tâm thế hành động?". Cuối ngày mở lại kết quả để đối chiếu thực tế — chỉ sau 21 ngày bạn sẽ thấy trực giác và vốn biểu tượng sắc bén hơn hẳn.',
        ],
      },
    ],
  },
  {
    slug: 'vong-tu-hoa-va-bieu-do-van-trinh-12-thang',
    title: 'Vòng Tứ Hóa (Lộc – Quyền – Khoa – Kỵ) & Cách Luận Biểu Đồ 12 Tháng',
    subtitle: 'Hiểu cơ chế bốn ngôi sao biến hóa làm rung động toàn bộ lá số qua từng năm, từng tháng.',
    category: 'tu-vi',
    categoryLabel: 'Tử Vi Đẩu Số',
    level: 'Trung cấp',
    readMinutes: 8,
    publishedAt: '2026-11-24',
    featured: false,
    accentIcon: '🌙',
    relatedAppId: 'tuvi',
    excerpt:
      'Nếu chính tinh là thể chất, thì Tứ Hóa (Lộc, Quyền, Khoa, Kỵ) chính là khí huyết lưu thông theo Thiên Can năm và tháng, tạo nên cao điểm cát lành hay điểm cần tiết chế.',
    keyTakeaways: [
      'Hóa Lộc chủ cơ hội, duyên lành và dòng tiền mở ra.',
      'Hóa Quyền chủ trách nhiệm, thế chủ động và lực đẩy thực thi.',
      'Hóa Khoa chủ quý nhân, danh tiếng sáng sủa và khả năng giải ách, minh triết.',
      'Hóa Kỵ chủ sự bận tâm, điểm nghẽn hoặc bài kiểm tra buộc ta chậm lại soi kỹ.',
    ],
    sections: [
      {
        heading: '1. Ba tầng Lưu Tứ Hóa chồng lớp khi xem vận năm',
        paragraphs: [
          'Trong lá số Tử Vi hiện đại (đặc biệt qua công cụ Biểu Đồ 12 Tháng trên TuViNow), một tháng âm lịch không chỉ chịu Tứ Hóa Gốc (theo Thiên Can năm sinh), mà còn nhận thêm Lưu Tứ Hóa của Năm xem hạn và Lưu Tứ Hóa của chính Tháng đó.',
          'Khi Lộc trùng Lộc (Song Lộc hội chiếu tại một cung) đồng thời vắng Kỵ phá, đó thường là cửa sổ vàng để mở dự án, đàm phán hay chuyển bước.',
        ],
      },
      {
        heading: '2. Gặp Kỵ Trùng Kỵ hay điểm tháng thấp không phải để sợ hãi',
        paragraphs: [
          'Hóa Kỵ bản chất là nước quy tụ về chỗ trũng: nếu gặp lúc Kỵ kích hoạt cung Quan Lộc hay Tài Bạch, lời khuyên đúng đắn là ưu tiên phòng thủ, rà soát hợp đồng, tránh vay mượn rủi ro cao và dồn sức hoàn thiện nội lực cho chu kỳ tăng trưởng tiếp theo.',
        ],
      },
    ],
  },
  {
    slug: 'thien-can-dia-chi-va-nap-am-60-hoa-giap',
    title: 'Thiên Can – Địa Chi & Bảng Nạp Âm 60 Hoa Giáp Giải Nghĩa Dễ Nhớ',
    subtitle: 'Nền tảng chung kết nối cả Tử Vi, Lục Hào, Kỳ Môn và lịch pháp Âm lịch Việt Nam.',
    category: 'ngu-hanh',
    categoryLabel: 'Âm Dương · Ngũ Hành',
    level: 'Cơ bản',
    readMinutes: 7,
    publishedAt: '2026-11-20',
    featured: false,
    accentIcon: '🧭',
    relatedAppId: 'tuvi',
    excerpt:
      '10 Thiên Can (khí trời) kết hợp 12 Địa Chi (chất đất) theo nguyên tắc dương ghép dương, âm ghép âm tạo nên 60 Hoa Giáp — chiếc đồng hồ vạn năng của huyền học Đông phương.',
    keyTakeaways: [
      'Thiên Can gồm 5 cặp Âm Dương theo Ngũ Hành: Giáp Ất (Mộc), Bính Đinh (Hỏa), Mậu Kỷ (Thổ), Canh Tân (Kim), Nhâm Quý (Thủy).',
      'Địa Chi ngoài Ngũ Hành còn mang theo các quan hệ Tam Hợp, Lục Hợp, Lục Xung, Tam Hình, Lục Hại.',
      'Mệnh Nạp Âm (Hải Trung Kim, Lư Trung Hỏa...) phản ánh sắc thái khí chất sâu hơn so với chỉ xem ngũ hành Thiên Can.',
    ],
    sections: [
      {
        heading: '1. Nhìn Can thấy ý chí, nhìn Chi thấy hoàn cảnh',
        paragraphs: [
          'Trong hầu hết các bộ môn Đông phương, Thiên Can giống phần lộ ra bên ngoài (ý hướng, danh nghĩa, xung lực thời gian), còn Địa Chi là đất chứa đựng lực lượng (gốc rễ, cung vị, quan hệ ẩn giấu).',
          'Nhờ nắm vững xung – hợp giữa Địa Chi (ví dụ Tý Ngọ xung, Dần Hợi hợp), bạn sẽ hiểu ngay vì sao một tháng âm lịch lại kích hoạt mạnh trục Di Chuyển hay Gia Đạo trên lá số.',
        ],
      },
      {
        heading: '2. Nạp Âm và lỗi hay gặp khi xem hợp tuổi',
        paragraphs: [
          'Nhiều bài viết mạng chỉ lấy Mệnh Nạp Âm sinh khắc để phán đôi lứa hợp hay khắc — đây là cách rút gọn quá đà. Trong mô-đun Hợp Hôn của TuViNow, Nạp Âm chỉ là 1 trong 4 trụ cột cùng Lục Hợp/Xung Địa Chi, Tứ Hóa liên kết Mệnh-Phu Thê và bộ sao tính cách cá nhân.',
        ],
      },
    ],
  },
  {
    slug: 'gieo-que-3-dong-xu-va-doc-que-bien',
    title: 'Cách Gieo Quẻ 3 Đồng Xu Đúng Tâm Pháp & Phân Tích Quẻ Biến',
    subtitle: 'Quy trình chuẩn bị tâm thế, xác định câu hỏi và diễn giải Lục Thân, Thế – Ứng.',
    category: 'kinh-dich',
    categoryLabel: 'Kinh Dịch · Lục Hào',
    level: 'Trung cấp',
    readMinutes: 6,
    publishedAt: '2026-11-16',
    featured: false,
    accentIcon: '🪙',
    relatedAppId: 'iching',
    excerpt:
      'Một quẻ Kinh Dịch chỉ linh ứng khi tâm tĩnh và câu hỏi rõ ràng một chủ thể – một việc – một mốc thời gian. Biết gieo đúng đã thắng một nửa chặng đường luận quẻ.',
    keyTakeaways: [
      'Không gieo thử cho vui hay gieo lặp lại nhiều lần cùng một câu hỏi trong thời gian ngắn.',
      'Quy tắc 3 đồng xu: 2 sấp 1 ngửa là Thiếu Dương (7), 2 ngửa 1 sấp là Thiếu Âm (8), 3 ngửa là Lão Dương (9 - động), 3 sấp là Lão Âm (6 - động).',
      'Hào Thế đại diện cho người hỏi; hào Ứng đại diện cho đối phương, công việc hoặc môi trường tương tác.',
    ],
    sections: [
      {
        heading: '1. Nguyên tắc "Bất nghi bất bốc, bất thành bất chiêm"',
        paragraphs: [
          'Tiền nhân dạy: việc không nghi nan thì không cần bói, tâm không thành khẩn và tập trung thì quẻ không hiện rõ. Trước khi nhấn nút gieo trên IChingNow, hãy gạt bớt tiếng ồn và đặt câu hỏi ở dạng cụ thể: ví dụ "Dự án X triển khai trong quý I có thuận lợi không?".',
        ],
      },
      {
        heading: '2. Đọc nhanh Thế – Ứng để nắm cục diện cuộc chơi',
        paragraphs: [
          'Sau khi hệ thống an xong quẻ, hãy nhìn xem Thế sinh Ứng hay Ứng sinh Thế, hai bên có Tuần Không hoặc Nguyệt Phá hay không. Nếu Thế vượng được Nhật Nguyệt sinh trợ và Dụng Thần đắc lực, bản thân đang nắm lợi thế chủ động.',
        ],
      },
    ],
  },
  {
    slug: 'ngu-hanh-sinh-khac-che-hoa-can-bang-van-khi',
    title: 'Ngũ Hành Sinh Khắc Chế Hóa: Hiểu Đúng Để Không Sợ Chữ "Khắc"',
    subtitle: 'Kim mộc thủy hỏa thổ vận hành theo vòng tròn cân bằng động chứ không phải thiện – ác.',
    category: 'ngu-hanh',
    categoryLabel: 'Âm Dương · Ngũ Hành',
    level: 'Cơ bản',
    readMinutes: 5,
    publishedAt: '2026-11-12',
    featured: false,
    accentIcon: '🔥',
    relatedAppId: 'iching',
    excerpt:
      'Hỏa khắc Kim mới rèn được thanh kiếm sắc, Mộc khắc Thổ mới giữ đất không sạt lở. Trong huyền học, Sinh thái quá thành lười biếng, Khắc đúng mực lại thành kỷ luật.',
    keyTakeaways: [
      'Vòng Tương Sinh nuôi dưỡng: Mộc → Hỏa → Thổ → Kim → Thủy → Mộc.',
      'Vòng Tương Khắc kìm hãm giữ khuôn khổ: Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim, Kim khắc Mộc.',
      'Phép Thông Quan (lấy hành ở giữa hòa giải hai hành khắc nhau) là chìa khóa ứng dụng thực tế.',
    ],
    sections: [
      {
        heading: '1. Thái quá và Bất cập đều cần điều tiết',
        paragraphs: [
          'Thủy nhiều quá khiến Mộc trôi dạt ("Thủy đa Mộc phiêu"); Hỏa vượng quá làm Thổ khô nứt. Bởi vậy một người xem bát tự hay Tử Vi cần nhìn sự thiếu – thừa toàn cục thay vì thuộc lòng "Mệnh Kim cứ phải thật nhiều Thổ".',
        ],
      },
      {
        heading: '2. Nghệ thuật Thông Quan trong giao tiếp và công việc',
        paragraphs: [
          'Nếu Thủy đang xung Hỏa căng thẳng (tình cảm nóng nảy thiếu lắng nghe), hành trung gian là Mộc (sự ôn hòa, sáng tạo, chia sẻ nhẹ nhàng): Thủy sinh Mộc rồi Mộc sinh Hỏa — biến xung đột thành động lực nâng đỡ.',
        ],
      },
    ],
  },
  {
    slug: 'luc-than-luc-thu-tim-dung-than-luc-hao',
    title: 'Lục Thân & Lục Thú Trong Lục Hào: Chọn Đúng Dụng Thần Cho Từng Câu Hỏi',
    subtitle: 'Biết chọn đúng hào Dụng Thần (Thê Tài, Quan Quỷ, Phụ Mẫu, Tử Tôn, Huynh Đệ) giúp giải quẻ trúng trọng tâm.',
    category: 'kinh-dich',
    categoryLabel: 'Kinh Dịch · Lục Hào',
    level: 'Chuyên sâu',
    readMinutes: 8,
    publishedAt: '2026-11-08',
    featured: false,
    accentIcon: '📜',
    relatedAppId: 'iching',
    excerpt:
      'Trong Lục Hào Nạp Giáp, sai Dụng Thần thì toàn bộ suy luận phía sau đều lệch hướng. Bài viết tổng hợp bảng ánh xạ Dụng Thần rõ ràng kèm sắc thái của Lục Thú.',
    keyTakeaways: [
      'Hỏi tiền bạc, đầu tư, người vợ → lấy Thê Tài làm Dụng Thần.',
      'Hỏi công danh, thăng chức, pháp lý, chồng → lấy Quan Quỷ làm Dụng Thần.',
      'Hỏi học hành, giấy tờ, hợp đồng, xe cộ, mái nhà → lấy Phụ Mẫu làm Dụng Thần.',
      'Hỏi sức khỏe con cái, thuốc thang, giải lo âu, thu nhập từ tay nghề → lấy Tử Tôn làm Dụng Thần.',
    ],
    sections: [
      {
        heading: '1. Chọn Dụng Thần theo bản chất việc hỏi',
        paragraphs: [
          'Ví dụ cùng đi thi cử, nhưng thi bằng lái xem trọng Phụ Mẫu (bằng cấp, bài thi), còn xin việc tại công ty lớn xem cả Quan Quỷ (vị trí, sếp) lẫn Phụ Mẫu (thư mời, hợp đồng). Công cụ IChingNow tự động an đầy đủ Lục Thân, Thế Ứng, Quẻ Thân và Tuần Không để bạn đối chiếu nhanh.',
        ],
      },
      {
        heading: '2. Lục Thú bổ sung sắc thái tình huống, không thay thế sinh khắc',
        paragraphs: [
          'Thanh Long chủ hỷ khánh và sự chính trực; Chu Tước chủ khẩu thiệt hoặc văn từ; Câu Trần chủ chậm trễ ổn định; Đằng Xà chủ lo âu bất định; Bạch Hổ chủ quyết đoán hoặc áp lực khẩn; Huyền Vũ chủ mập mờ kín đáo. Chỉ dùng Lục Thú để tô màu sau khi đã tính vượng suy Ngũ Hành.',
        ],
      },
    ],
  },
  {
    slug: 'nghe-thuat-dat-cau-hoi-mo-trong-tarot',
    title: 'Nghệ Thuật Đặt Câu Hỏi Mở & Trải Bài 3 Lá Không Lệ Thuộc Phán Đoán',
    subtitle: 'Chuyển từ câu hỏi Có/Không sang những câu hỏi mở khóa hành động thực tế.',
    category: 'tarot',
    categoryLabel: 'Tarot & Trực Giác',
    level: 'Trung cấp',
    readMinutes: 5,
    publishedAt: '2026-11-04',
    featured: false,
    accentIcon: '✨',
    relatedAppId: 'tarot',
    excerpt:
      'Thay vì hỏi "Người ấy có quay lại không?", câu hỏi "Điều gì đang cản trở kết nối và bước tiếp theo lành mạnh nhất cho mình là gì?" luôn cho trải bài sâu sắc gấp nhiều lần.',
    keyTakeaways: [
      'Câu hỏi Có/Không dễ đưa tâm lý vào thế bị động chờ đợi.',
      'Cấu trúc trải 3 lá linh hoạt nhất: Bối cảnh – Thách thức/Điểm mù – Gợi ý hành động.',
      'Kết hợp Tarot với ghi chú phản tư sau 1 tuần giúp kiểm chứng tính chính xác của trực giác.',
    ],
    sections: [
      {
        heading: '1. Ba công thức viết câu hỏi chuẩn khi dùng TarotNow',
        paragraphs: [
          'Khi nhập câu hỏi vào TarotNow, bạn có thể thử 3 mẫu sau: (1) "Động lực cốt lõi của tình huống X là gì?", (2) "Nguồn lực nào mình đang bỏ quên?", (3) "Nếu chọn phương án A so với B, điều gì cần chuẩn bị về mặt tâm thế?".',
        ],
      },
    ],
  },
  {
    slug: 'doc-hop-hon-tu-vi-khong-chi-nhin-cung-phu-the',
    title: 'Luận Hợp Hôn Tử Vi Chuyên Sâu: Đừng Chỉ Nhìn Cung Phu Thê Đơn Lẻ',
    subtitle: 'Cơ chế đối chiếu 4 trụ cột: Nạp Âm – Chi Tứ Hành – Tứ Hóa Tương Tác – Tâm Tính Cá Nhân.',
    category: 'tu-vi',
    categoryLabel: 'Tử Vi Đẩu Số',
    level: 'Chuyên sâu',
    readMinutes: 7,
    publishedAt: '2026-10-30',
    featured: false,
    accentIcon: '💑',
    relatedAppId: 'tuvi',
    excerpt:
      'Hai lá số có thực sự "hợp" hay không không thể kết luận chỉ vì hai chữ Tương Khắc hay cung Phu Thê có sát tinh. Cần xem cả cung Phúc Đức và Tứ Hóa người này kích hoạt sang người kia.',
    keyTakeaways: [
      'Cung Phu Thê chỉ phản ánh mẫu hình bạn đời và kỳ vọng; cung Phúc Đức và Tật Ách lại quyết định sức bền nội tâm khi chung sống.',
      'Tứ Hóa tương tác (Phi Tinh từ Mệnh người A vào Phu Thê/Mệnh người B) cho thấy hai người nâng đỡ hay tạo áp lực tâm lý cho nhau.',
      'Sự đối xứng A ↔ B luôn phải giữ nguyên điểm dù đặt ai ở bên trái hay phải.',
    ],
    sections: [
      {
        heading: '1. Vì sao cùng cung Phu Thê có Sát tinh vẫn có cặp rất bền?',
        paragraphs: [
          'Nhiều cặp đôi cả hai cùng mang tính độc lập mạnh (Phá Quân, Thất Sát, Vũ Khúc), thoạt nhìn dễ xung đột. Nhưng nếu khoảng cách nghề nghiệp hợp lý ("lệch pha giờ giấc" hoặc mỗi người làm chủ một mảng), tính chất "hình khắc" được giải tỏa thành sự nể trọng lẫn nhau.',
        ],
      },
    ],
  },
  {
    slug: 'nhat-ky-huyen-hoc-doi-chieu-tu-vi-kinh-dich-tarot',
    title: 'Nhật Ký Huyền Học: Phối Hợp Tử Vi, Kinh Dịch & Tarot Trong Một Tuần Làm Việc',
    subtitle: 'Mỗi bộ môn mạnh ở một tầng thời gian khác nhau: biết dùng đúng chỗ sẽ cực kỳ hiệu quả.',
    category: 'thuc-hanh',
    categoryLabel: 'Phương Pháp Thực Hành',
    level: 'Cơ bản',
    readMinutes: 5,
    publishedAt: '2026-10-25',
    featured: false,
    accentIcon: '📓',
    relatedAppId: 'spiritnow',
    excerpt:
      'Tử Vi cho bản đồ chiến lược cả năm – tháng; Kinh Dịch soi sáng một quyết định cụ thể trước mắt; Tarot giúp lắng nghe trạng thái cảm xúc và trực giác trong ngày.',
    keyTakeaways: [
      'Tử Vi (TuViNow): tầm nhìn dài hạn — chu kỳ 10 năm, 1 năm, 12 tháng âm lịch.',
      'Kinh Dịch (IChingNow): quyết sách sự việc đơn lẻ — có nên ký, nên chờ, hướng tiến thoái.',
      'Tarot (TarotNow) + SpiritNow: soi tâm lý, năng lượng ngày và tạo thói quen tự quan sát.',
    ],
    sections: [
      {
        heading: '1. Trình tự 3 bước tham khảo thông minh mà không loạn thông tin',
        paragraphs: [
          'Đừng hỏi cùng một việc liên tiếp cả 3 công cụ để tìm bằng được câu trả lời vừa ý. Hãy dùng TuViNow đầu tháng để xem vùng chủ đề cần ưu tiên/tránh né; khi phát sinh bước ngoặt cụ thể mới lập quẻ IChingNow; còn buổi sáng mở SpiritNow hoặc TarotNow để giữ sự tỉnh thức.',
        ],
      },
    ],
  },
  {
    slug: 'luu-tru-chiêm-nghiem-va-quan-ly-chu-ky-voi-notenow',
    title: 'Xây Dựng Kho Chiêm Nghiệm Cá Nhân Với SpiritNow & NoteNow',
    subtitle: 'Vì sao việc ghi chép lại dự đoán và kết quả thật là bí quyết duy nhất giúp lên tay nhanh.',
    category: 'thuc-hanh',
    categoryLabel: 'Phương Pháp Thực Hành',
    level: 'Cơ bản',
    readMinutes: 4,
    publishedAt: '2026-10-20',
    featured: false,
    accentIcon: '📝',
    relatedAppId: 'notenow',
    excerpt:
      'Đọc 100 cuốn sách mà không kiểm chứng trên chính dữ kiện cuộc đời mình thì kiến thức vẫn nằm trên giấy. NoteNow giúp chuyển mọi quẻ Dịch và tháng Tử Vi thành sổ tay thực nghiệm.',
    keyTakeaways: [
      'Bấm "Lưu vào NoteNow" ngay trong TuViNow / IChingNow / TarotNow để giữ nguyên bối cảnh câu hỏi và mốc thời gian.',
      'Ghi lại 2–3 dòng cảm nhận thực tế khi kết thúc tháng âm lịch hoặc sau khi sự việc ngã ngũ.',
      'Dùng thẻ (tag) theo chủ đề như #tuvinow #kinhdich #su-nghiep để tra lại nhanh sau 6–12 tháng.',
    ],
    sections: [
      {
        heading: '1. Nguyên tắc 3 dòng ghi chú sau mỗi tháng âm lịch',
        paragraphs: [
          'Cuối mỗi tháng âm lịch, mở lại NoteNow xem checklist tháng bạn đã lưu từ TuViNow: việc nào đã ứng nghiệm, rủi ro nào bạn né tránh thành công, điều gì khác với dự đoán ban đầu? Sau một năm bạn sẽ có bộ tài liệu sống vô giá của riêng mình.',
        ],
      },
    ],
  },
];

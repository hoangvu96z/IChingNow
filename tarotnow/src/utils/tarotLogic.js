/**
 * Helper logic for Tarot drawing with weights and orientations
 */

/**
 * Perform a weighted random draw of cards from the deck without duplicates.
 * 
 * @param {Array} deck Full deck of 78 cards from cards.json
 * @param {number} count Number of cards to draw
 * @param {Object} weights Group weights: { major, cups, pentacles, swords, wands }
 * @param {boolean} reversedEnabled Whether reversed orientation is enabled
 * @param {number} reversedRate Probability of a card being reversed (0 to 1)
 * @returns {Array} List of drawn card objects with orientation and position
 */
export function drawTarotCards(deck, count, weights, reversedEnabled, reversedRate = 0.5) {
  if (!deck || deck.length === 0) {
    throw new Error("Deck is empty or not loaded");
  }

  // Work with a mutable copy of the deck
  let availableDeck = [...deck];
  const results = [];
  
  // Total weights check
  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
  if (totalWeight <= 0) {
    throw new Error("Tổng trọng số phải lớn hơn 0");
  }

  // Ensure count does not exceed available cards
  const drawCount = Math.min(count, availableDeck.length);

  for (let i = 0; i < drawCount; i++) {
    // 1. Group cards currently available in the deck by their category
    const groups = {
      major: availableDeck.filter(c => c.arcana === "Major"),
      cups: availableDeck.filter(c => c.suit === "Cups"),
      pentacles: availableDeck.filter(c => c.suit === "Pentacles"),
      swords: availableDeck.filter(c => c.suit === "Swords"),
      wands: availableDeck.filter(c => c.suit === "Wands")
    };

    // 2. Identify active groups that have cards left and have a weight > 0
    const activeGroups = [];
    let activeWeightsSum = 0;

    for (const [key, value] of Object.entries(weights)) {
      if (value > 0 && groups[key] && groups[key].length > 0) {
        activeGroups.push({ groupKey: key, weight: value, cards: groups[key] });
        activeWeightsSum += value;
      }
    }

    // If no active groups have cards, break (we ran out of cards in weight-active groups)
    if (activeGroups.length === 0) {
      break;
    }

    // 3. Select a group based on weight
    let randomWeightVal = Math.random() * activeWeightsSum;
    let chosenGroupObj = null;

    for (const groupObj of activeGroups) {
      randomWeightVal -= groupObj.weight;
      if (randomWeightVal <= 0) {
        chosenGroupObj = groupObj;
        break;
      }
    }

    // Fallback just in case
    if (!chosenGroupObj) {
      chosenGroupObj = activeGroups[activeGroups.length - 1];
    }

    // 4. Draw a random card from the chosen group
    const groupCards = chosenGroupObj.cards;
    const randomCardIndex = Math.floor(Math.random() * groupCards.length);
    const chosenCard = groupCards[randomCardIndex];

    // 5. Determine orientation
    let orientation = "upright";
    if (reversedEnabled) {
      orientation = Math.random() < reversedRate ? "reversed" : "upright";
    }

    // 6. Push to results and remove from available deck
    results.push({
      ...chosenCard,
      orientation,
      drawPosition: i + 1
    });

    availableDeck = availableDeck.filter(c => c.id !== chosenCard.id);
  }

  return results;
}

export function createSeededRandom(seed) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return function () {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/**
 * Assign orientation helper
 */
export function assignOrientation(cards, reversedEnabled, reversedRate, seed) {
  const rng = createSeededRandom(seed + 1);
  return cards.map(card => {
    if (!reversedEnabled) {
      return { ...card, orientation: "upright" };
    }
    const isReversed = rng() < reversedRate;
    return { ...card, orientation: isReversed ? "reversed" : "upright" };
  });
}

/**
 * Standard spread presets
 */
export const SPREADS = [
  { id: "single", name: "1 Lá (Rút nhanh)", count: 1, positions: ["Đại diện cho tình hình của bạn"] },

  // ── Yes / No ──────────────────────────────────────────────────────────────
  {
    id: "yes-no",
    name: "Yes / No (Câu trả lời nhanh)",
    count: 1,
    positions: ["Câu trả lời"],
    layout: "yes-no",
    description: "Rút 1 lá duy nhất để nhận câu trả lời Yes / No trực tiếp từ vũ trụ.",
    icon: "⚡",
    category: "quick"
  },

  // ── 3-card spreads ────────────────────────────────────────────────────────
  {
    id: "ppf",
    name: "3 Lá — Quá khứ · Hiện tại · Tương lai",
    count: 3,
    positions: ["Quá khứ (Past)", "Hiện tại (Present)", "Tương lai (Future)"],
    layout: "row",
    description: "Trải bài kinh điển nhất — nhìn lại hành trình, nắm bắt hiện tại, hướng tới tương lai.",
    icon: "⏳",
    category: "classic"
  },
  {
    id: "soa",
    name: "3 Lá — Tình huống · Trở ngại · Lời khuyên",
    count: 3,
    positions: ["Tình huống (Situation)", "Trở ngại (Obstacle)", "Lời khuyên (Advice)"],
    layout: "row",
    icon: "🎯",
    category: "decision"
  },
  {
    id: "mha",
    name: "3 Lá — Suy nghĩ · Cảm xúc · Hành động",
    count: 3,
    positions: ["Suy nghĩ (Mind)", "Cảm xúc (Heart)", "Hành động (Action)"],
    layout: "row",
    icon: "💡",
    category: "insight"
  },
  {
    id: "opt",
    name: "3 Lá — Lựa chọn A · B · Gợi ý",
    count: 3,
    positions: ["Lựa chọn A (Option A)", "Lựa chọn B (Option B)", "Gợi ý (Guidance)"],
    layout: "row",
    icon: "🔀",
    category: "decision"
  },
  {
    id: "hbp",
    name: "3 Lá — Hỗ trợ · Cản trở · Tiềm năng",
    count: 3,
    positions: ["Điều hỗ trợ (What Helps)", "Điều cản trở (What Blocks)", "Tiềm năng (Potential)"],
    layout: "row",
    icon: "🌱",
    category: "insight"
  },

  // ── 5-card spreads ────────────────────────────────────────────────────────
  {
    id: "five-cross",
    name: "5 Lá — Chữ thập (Cross)",
    count: 5,
    positions: ["Nền tảng/Quá khứ", "Hiện trạng", "Trở ngại/Thách thức", "Lời khuyên", "Kết quả tương lai"],
    layout: "cross-5",
    description: "Hình chữ thập 5 lá — nhìn tổng quan tình hình từ nhiều phương diện.",
    icon: "✚",
    category: "classic"
  },
  {
    id: "five-decision",
    name: "5 Lá — Ngã rẽ lựa chọn",
    count: 5,
    positions: ["Lựa chọn A", "Lựa chọn B", "Yếu tố cần biết", "Yếu tố nên tránh", "Lời khuyên tổng hợp"],
    layout: "row",
    icon: "🔱",
    category: "decision"
  },
  {
    id: "five-relationship",
    name: "5 Lá — Tình cảm & Mối quan hệ",
    count: 5,
    positions: ["Bạn (Self)", "Đối phương (Partner)", "Liên kết chung (Dynamic)", "Rào cản/Thách thức", "Xu hướng tương lai"],
    layout: "row",
    description: "Trải bài khám phá năng lượng trong mối quan hệ tình cảm hoặc đối tác.",
    icon: "💑",
    category: "relationship"
  },
  {
    id: "career-5",
    name: "5 Lá — Sự nghiệp & Công việc",
    count: 5,
    positions: ["Hiện trạng công việc", "Điểm mạnh của bạn", "Thách thức phía trước", "Cơ hội tiềm ẩn", "Kết quả nếu hành động ngay"],
    layout: "row",
    description: "Trải bài chuyên cho sự nghiệp — phân tích thực lực, thách thức và hướng phát triển.",
    icon: "💼",
    category: "career"
  },

  // ── 7-card spreads ────────────────────────────────────────────────────────
  {
    id: "horseshoe",
    name: "7 Lá — Móng ngựa (Horseshoe)",
    count: 7,
    positions: [
      "Quá khứ xa (Distant Past)",
      "Quá khứ gần (Recent Past)",
      "Hiện tại (Present)",
      "Tương lai gần (Near Future)",
      "Ảnh hưởng xung quanh (Influences)",
      "Rào cản/Thách thức (Obstacle)",
      "Kết quả cuối cùng (Outcome)"
    ],
    layout: "horseshoe",
    description: "Vòng cung 7 lá hình móng ngựa — dòng chảy thời gian toàn diện từ quá khứ đến tương lai.",
    icon: "🧲",
    category: "classic"
  },
  {
    id: "relationship-7",
    name: "7 Lá — Phân tích mối quan hệ chuyên sâu",
    count: 7,
    positions: [
      "Bạn nhìn nhận mối quan hệ thế nào",
      "Đối phương nhìn nhận thế nào",
      "Nền tảng mối quan hệ",
      "Điểm mạnh chung",
      "Điểm cần cải thiện",
      "Thách thức lớn nhất",
      "Tiềm năng tương lai"
    ],
    layout: "horseshoe",
    description: "Phân tích sâu năng lượng cả hai phía trong mối quan hệ.",
    icon: "💞",
    category: "relationship"
  },

  // ── Celtic Cross (10 lá) ──────────────────────────────────────────────────
  {
    id: "celtic-cross",
    name: "10 Lá — Celtic Cross (Thánh giá Celtic)",
    count: 10,
    positions: [
      "Tình huống hiện tại (Present Situation)",    // 1 — center
      "Thách thức / Giao thoa (Challenge)",          // 2 — crosses #1
      "Nền tảng / Gốc rễ (Foundation)",             // 3 — below
      "Quá khứ gần (Recent Past)",                   // 4 — left
      "Khả năng tốt nhất (Best Outcome)",            // 5 — above
      "Tương lai gần (Near Future)",                  // 6 — right
      "Bạn trong tình huống này (You/Your Attitude)",// 7 — staff bottom
      "Ảnh hưởng bên ngoài (External Influences)",   // 8 — staff 2nd
      "Hy vọng & Nỗi sợ (Hopes & Fears)",           // 9 — staff 3rd
      "Kết quả cuối cùng (Final Outcome)"            // 10 — staff top
    ],
    layout: "celtic-cross",
    description: "Trải bài nổi tiếng nhất thế giới — 10 lá bài cho cái nhìn toàn diện nhất về tình huống của bạn.",
    icon: "✟",
    category: "classic"
  },

  // ── Tết Đinh Mùi 2027 (seasonal) ──────────────────────────────────────────────
  {
    id: "tet-year-ahead",
    name: "5 Lá — Bản đồ năm mới 4 mùa (Tết Đinh Mùi)",
    count: 5,
    positions: [
      "Năng lượng chủ đạo của năm",
      "Mùa Xuân — hạt giống cần gieo",
      "Mùa Hạ — điều cần đẩy mạnh",
      "Mùa Thu — thành quả & điều chỉnh",
      "Mùa Đông — điều cần buông bỏ, tổng kết"
    ],
    layout: "row",
    description: "Trải bài đầu năm: năng lượng chủ đạo và bốn mùa Xuân – Hạ – Thu – Đông để lên kế hoạch cả năm.",
    icon: "🧧",
    category: "tet"
  },

  // ── Custom ────────────────────────────────────────────────────────────────
  {
    id: "custom",
    name: "Tùy chỉnh X Lá (Narrative spread)",
    count: 3,
    positions: [],
    layout: "row",
    icon: "🎨",
    category: "custom"
  }
];

export const DEFAULT_SPREAD_ID = "ppf";

const LEGACY_SPREAD_IDS = {
  "past-present-future": "ppf",
  "1-card": "single"
};

export function normalizeSpreadId(spreadId) {
  const normalizedId = LEGACY_SPREAD_IDS[spreadId] || spreadId;
  return SPREADS.some(spread => spread.id === normalizedId)
    ? normalizedId
    : DEFAULT_SPREAD_ID;
}

export const PERSPECTIVES = [
  { key: "general", id: "general", name: "Tổng quan (General)" },
  { key: "love", id: "love", name: "Tình cảm (Love)" },
  { key: "career", id: "career", name: "Công việc (Career)" },
  { key: "money", id: "money", name: "Tài chính (Money)" },
  { key: "family", id: "family", name: "Gia đình (Family)" },
  { key: "feelings", id: "feelings", name: "Cảm xúc (Feelings)" },
  { key: "action", id: "action", name: "Hành động (Action)" }
];

/**
 * Static Role Assigner
 */
export function getCardRole(card, orientation) {
  const isUpright = orientation === "upright";
  
  if (card.arcana === "Major") {
    const positiveMajorNumbers = [19, 17, 21, 7, 8, 10, 11, 1, 14, 3, 4, 5, 6];
    if (positiveMajorNumbers.includes(card.number)) {
      return isUpright ? "support" : "neutral";
    }
    const challengingMajorNumbers = [16, 13, 15, 18, 12, 20];
    if (challengingMajorNumbers.includes(card.number)) {
      return "block";
    }
  } else if (card.arcana === "Minor") {
    const isCourt = ["Page", "Knight", "Queen", "King"].includes(card.rank);
    if (!isCourt) {
      if (card.suit === "Wands" || card.suit === "Cups") {
        return isUpright ? "support" : "neutral";
      }
      if (card.suit === "Swords" && ["Three", "Five", "Seven", "Nine", "Ten"].includes(card.rank)) {
        return "block";
      }
      if (card.suit === "Pentacles" && card.rank === "Five") {
        return "block";
      }
    }
  }
  return "neutral";
}

/**
 * Get context-specific meaning of a card
 */
export function getMeaningField(card, perspective, orientation) {
  if (!card) return "";
  const map = {
    love: card.meanings?.love_upright ? card.meanings : null,
    career: card.meanings?.career_upright ? card.meanings : null,
    money: card.meanings?.money_upright ? card.meanings : null,
    family: card.meanings?.family_upright ? card.meanings : null,
    feelings: card.meanings?.feelings_upright ? card.meanings : null,
    action: card.meanings?.action_upright ? card.meanings : null
  };
  const meaningObj = map[perspective];
  if (meaningObj) {
    const key = `${perspective}_${orientation}`;
    return meaningObj[key] || meaningObj[`${perspective}_upright`] || "";
  }
  const fallbackKey = `general_${orientation}`;
  return card.meanings?.[fallbackKey] || card.meanings?.general_upright || "";
}

export function getCardMeaning(card, context = "general", orientation = "upright") {
  return getMeaningField(card, context, orientation);
}

function dailyTarotSeed(date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/** The same local-date seeded draw used by TarotNow's free daily card. */
export function getDailyTarotCard(tarotCards, date = new Date()) {
  if (!Array.isArray(tarotCards) || tarotCards.length === 0) return null;

  const rng = createSeededRandom(dailyTarotSeed(date));
  const card = tarotCards[Math.floor(rng() * tarotCards.length)];
  return { ...card, orientation: rng() > 0.7 ? 'reversed' : 'upright' };
}

/** Reconstruct an already-saved daily card using TarotNow's existing orientation rule. */
export function getSavedDailyTarotCard(tarotCards, cardId, date = new Date()) {
  if (!Array.isArray(tarotCards) || cardId == null) return null;
  const card = tarotCards.find((candidate) => candidate.id === cardId);
  if (!card) return null;
  const rng = createSeededRandom(dailyTarotSeed(date));
  rng();
  return { ...card, orientation: rng() > 0.7 ? 'reversed' : 'upright' };
}

/**
 * Capitalize first letter of string
 */
function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Pattern metrics computation
 */
export function computePatternMetrics(cards) {
  if (!Array.isArray(cards) || cards.length === 0) {
    return {
      total: 0,
      majorRatio: 0,
      reversedRatio: 0,
      dominantSuit: null,
      dominantSuitRatio: 0,
      supportCount: 0,
      blockCount: 0,
      courtRatio: 0
    };
  }

  const total = cards.length;
  const majorCount = cards.filter(c => c?.arcana === "Major").length;
  const reversedCount = cards.filter(c => c?.orientation === "reversed").length;
  const suits = { Cups: 0, Pentacles: 0, Swords: 0, Wands: 0 };
  let supportCount = 0;
  let blockCount = 0;

  cards.forEach(c => {
    if (!c) return;
    if (c.suit && c.suit in suits) suits[c.suit]++;
    const role = getCardRole(c, c.orientation);
    if (role === "support") supportCount++;
    if (role === "block") blockCount++;
  });

  const maxSuitCount = Math.max(...Object.values(suits));
  const dominantSuit = maxSuitCount > 0
    ? Object.keys(suits).reduce((a, b) => suits[a] > suits[b] ? a : b)
    : null;
  const dominantSuitRatio = dominantSuit ? suits[dominantSuit] / total : 0;
  const courtCount = cards.filter(c => c && ["Page", "Knight", "Queen", "King"].includes(c.rank)).length;

  return {
    total,
    majorRatio: majorCount / total,
    reversedRatio: reversedCount / total,
    dominantSuit,
    dominantSuitRatio,
    supportCount,
    blockCount,
    courtRatio: courtCount / total
  };
}

/**
 * Position Mapper Table
 */
export const POSITION_TABLE = {
  one_card: {
    general: {
      vi: "Điều bạn cần biết ngay lúc này",
      en: "What you need to know right now"
    },
    love: {
      vi: "Điều đang thật sự diễn ra trong lòng bạn hoặc giữa hai người",
      en: "What is truly happening in your heart or between you two"
    },
    career: {
      vi: "Điều đang chi phối công việc của bạn lúc này",
      en: "What is governing your work right now"
    },
    money: {
      vi: "Điều bạn cần lưu tâm về tài chính lúc này",
      en: "What you need to keep in mind about finance right now"
    },
    family: {
      vi: "Điều đang tác động đến không khí gia đình lúc này",
      en: "What is impacting the family atmosphere right now"
    },
    feelings: {
      vi: "Cảm xúc thật bạn đang mang mà chưa gọi tên",
      en: "True feelings you carry but haven't named"
    },
    action: {
      vi: "Việc cụ thể bạn nên làm ngay",
      en: "Specific action you should take right now"
    }
  },
  three_card: {
    general: {
      vi: ["Điều đang nâng đỡ bạn", "Điều đang làm bạn kẹt", "Hướng có thể mở ra"],
      en: ["What is supporting you", "What is keeping you stuck", "Paths that can open up"]
    },
    love: {
      vi: ["Điều bạn đang cảm nhận thật", "Điều đang cản trở kết nối", "Điều nên làm tiếp theo"],
      en: ["What you are truly feeling", "What is hindering connection", "What you should do next"]
    },
    career: {
      vi: ["Điểm mạnh bạn đang có", "Trở ngại trong công việc", "Bước tiến khả thi"],
      en: ["Your current strengths", "Obstacles in your career", "Possible next step"]
    },
    money: {
      vi: ["Nguồn lực bạn đang có", "Rủi ro đang tồn tại", "Hướng xử lý hợp lý"],
      en: ["Resources you have", "Existing risks", "Reasonable path to handle"]
    },
    family: {
      vi: ["Điều đang giữ gia đình ổn định", "Căng thẳng đang âm ỉ", "Cách hoà giải khả thi"],
      en: ["What keeps family stable", "Simmering tension", "Possible reconciliation path"]
    },
    feelings: {
      vi: ["Cảm xúc bề mặt bạn nhận ra", "Cảm xúc sâu bạn đang né", "Điều cảm xúc này đang cần"],
      en: ["Surface feelings you recognize", "Deep feelings you avoid", "What this feeling needs"]
    },
    action: {
      vi: ["Việc nên bắt đầu trước", "Việc nên tạm dừng", "Việc nên chuẩn bị tiếp theo"],
      en: ["What to start first", "What to temporarily pause", "What to prepare next"]
    }
  },
  five_card: {
    general: {
      vi: ["Gốc rễ của chuyện này", "Điều đang diễn ra ngay lúc này", "Điểm mù hoặc nút thắt chính", "Điều nên ưu tiên lúc này", "Kết quả nếu giữ nguyên nhịp hiện tại"],
      en: ["Root of the matter", "What is happening right now", "Blind spot or core knot", "What to prioritize right now", "Outcome if current rhythm is kept"]
    },
    love: {
      vi: ["Gốc rễ của cảm xúc hoặc mối quan hệ", "Trạng thái hiện tại giữa hai người", "Điều chưa ai nói ra", "Điều nên ưu tiên trong cách cư xử", "Chiều hướng mối quan hệ sẽ đi"],
      en: ["Root of the emotions or relationship", "Current state between the two of you", "What has gone unsaid", "What to prioritize in behavior", "Trend the relationship will take"]
    },
    career: {
      vi: ["Nguyên nhân sâu của tình trạng công việc", "Diễn biến công việc hiện tại", "Rào cản chưa được nhìn thẳng", "Kỹ năng hoặc quyết định cần ưu tiên", "Kết quả nếu giữ cách làm hiện tại"],
      en: ["Deep cause of the work situation", "Current work developments", "Obstacles not faced directly", "Skill or decision to prioritize", "Outcome if current method is kept"]
    },
    money: {
      vi: ["Gốc của vấn đề tài chính", "Tình trạng tài chính hiện tại", "Rủi ro bị bỏ qua", "Hành động tài chính cần ưu tiên", "Kết quả nếu không thay đổi"],
      en: ["Root of the financial issue", "Current financial status", "Risks being overlooked", "Financial action to prioritize", "Outcome if unchanged"]
    },
    family: {
      vi: ["Gốc rễ của tình huống gia đình", "Không khí gia đình hiện tại", "Hiểu lầm chưa được gỡ", "Điều cần ưu tiên để hoà giải", "Chiều hướng gia đình sẽ đi"],
      en: ["Root of the family situation", "Current family atmosphere", "Unresolved misunderstandings", "What to prioritize to reconcile", "Trend the family will take"]
    },
    feelings: {
      vi: ["Gốc của cảm xúc đang mang", "Cảm xúc đang chi phối hiện tại", "Phần cảm xúc bị né tránh", "Điều cảm xúc cần được đáp ứng", "Trạng thái cảm xúc sẽ tới nếu không xử lý"],
      en: ["Root of the current emotion", "Emotion dominating right now", "Part of emotion being avoided", "What the emotion needs to be met", "Future emotional state if unaddressed"]
    },
    action: {
      vi: ["Lý do cần hành động", "Hành động đang được thực hiện hoặc trì hoãn", "Rào cản khiến chưa hành động", "Hành động cần ưu tiên ngay", "Kết quả nếu hành động đúng lúc"],
      en: ["Reason action is needed", "Action being taken or delayed", "Barrier preventing action", "Action to prioritize immediately", "Outcome if acted timely"]
    }
  },
  ten_card: {
    general: {
      vi: [
        "Tình huống hiện tại",
        "Thử thách trực tiếp đang đối mặt",
        "Nền tảng hoặc nguyên nhân từ trước",
        "Hướng đang tiến tới trong ngắn hạn",
        "Điều đang ảnh hưởng từ bên trên, ngoài tầm kiểm soát trực tiếp",
        "Điều đang âm thầm tác động từ bên trong",
        "Cách bạn nhìn nhận bản thân trong chuyện này",
        "Cách người khác hoặc hoàn cảnh nhìn nhận bạn",
        "Điều bạn đang hy vọng hoặc lo sợ",
        "Kết quả nếu giữ nguyên nhịp hiện tại"
      ],
      en: [
        "Current situation",
        "Direct challenge being faced",
        "Foundation or past cause",
        "Short-term direction ahead",
        "External influence beyond control",
        "Silent influence from within",
        "How you perceive yourself here",
        "How others or circumstances perceive you",
        "What you hope for or fear",
        "Outcome if current rhythm is kept"
      ]
    }
  }
};

const PRESET_POSITION_ROLES = {
  "tet-year-ahead": {
    vi: [
      "Năng lượng chủ đạo của năm mới",
      "Mùa Xuân — hạt giống cần gieo",
      "Mùa Hạ — điều cần đẩy mạnh",
      "Mùa Thu — thành quả và điều chỉnh",
      "Mùa Đông — điều cần buông bỏ và tổng kết"
    ],
    en: [
      "Core energy of the new year",
      "Spring — seeds to plant",
      "Summer — what to push forward",
      "Autumn — harvest and adjustment",
      "Winter — what to release and review"
    ]
  },
  "yes-no": {
    vi: ["Câu trả lời"],
    en: ["Answer"]
  },
  horseshoe: {
    vi: [
      "Quá khứ xa",
      "Quá khứ gần",
      "Hiện tại",
      "Tương lai gần",
      "Ảnh hưởng xung quanh",
      "Rào cản hoặc thách thức",
      "Kết quả cuối cùng"
    ],
    en: [
      "Distant past",
      "Recent past",
      "Present",
      "Near future",
      "Surrounding influences",
      "Obstacle or challenge",
      "Final outcome"
    ]
  },
  "relationship-7": {
    vi: [
      "Cách bạn nhìn nhận mối quan hệ",
      "Cách đối phương nhìn nhận mối quan hệ",
      "Nền tảng của mối quan hệ",
      "Điểm mạnh chung",
      "Điểm cần cải thiện",
      "Thách thức lớn nhất",
      "Tiềm năng tương lai"
    ],
    en: [
      "How you see the relationship",
      "How your partner sees the relationship",
      "The relationship's foundation",
      "Shared strengths",
      "What needs improvement",
      "The greatest challenge",
      "Future potential"
    ]
  }
};

function getPositionRoles(spreadType, perspective, language = "vi") {
  const normalizedType = normalizeSpreadId(spreadType);
  const presetRoles = PRESET_POSITION_ROLES[normalizedType] || PRESET_POSITION_ROLES[spreadType];
  if (presetRoles) return presetRoles[language] || presetRoles.vi;

  let spreadKey = "three_card";
  if (normalizedType === "single") spreadKey = "one_card";
  else if (["five-cross", "five-decision", "five-relationship", "career-5"].includes(normalizedType)) spreadKey = "five-card";
  else if (["celtic-cross", "ten_card"].includes(normalizedType)) spreadKey = "ten_card";
  
  const mapKey = spreadKey.replace("-", "_");
  const spreadMap = POSITION_TABLE[mapKey] || POSITION_TABLE.three_card;
  const pMap = spreadMap[perspective] || spreadMap.general;
  return pMap[language] || pMap.vi;
}

/**
 * Impact Voice Phrases Table
 */
export const IMPACT_VOICE = {
  general: {
    upright: {
      vi: "Đây là điều bạn có thể dùng ngay để nhìn tình huống rõ hơn.",
      en: "This is something you can use immediately to see the situation more clearly."
    },
    reversed: {
      vi: "Đây là điều đang bị bỏ qua và khiến tình huống rối hơn cần thiết.",
      en: "This is something being overlooked, making the situation more complicated than necessary."
    }
  },
  love: {
    upright: {
      vi: "Điều này đang định hình cách hai người hiểu nhau lúc này.",
      en: "This is currently shaping the way you two understand each other."
    },
    reversed: {
      vi: "Điều này đang bị hiểu lệch và cần được làm rõ sớm.",
      en: "This is being misunderstood and needs to be clarified soon."
    }
  },
  career: {
    upright: {
      vi: "Điều này ảnh hưởng trực tiếp đến nhịp làm việc của bạn.",
      en: "This directly affects your working rhythm."
    },
    reversed: {
      vi: "Điều này đang cản bạn phát huy đúng năng lực.",
      en: "This is preventing you from demonstrating your true capacity."
    }
  },
  money: {
    upright: {
      vi: "Điều này liên quan trực tiếp đến quyết định tài chính sắp tới.",
      en: "This is directly related to your upcoming financial decisions."
    },
    reversed: {
      vi: "Điều này là điểm rủi ro tài chính cần chú ý ngay.",
      en: "This is a financial risk point that needs immediate attention."
    }
  },
  family: {
    upright: {
      vi: "Điều này ảnh hưởng đến không khí chung trong nhà.",
      en: "This affects the general atmosphere in the house."
    },
    reversed: {
      vi: "Điều này là nguồn căng thẳng chưa được giải quyết.",
      en: "This is a source of unresolved tension."
    }
  },
  feelings: {
    upright: {
      vi: "Đây là phần cảm xúc bạn nên thừa nhận với chính mình.",
      en: "This is the part of your emotions you should admit to yourself."
    },
    reversed: {
      vi: "Đây là phần cảm xúc bạn đang né tránh gọi tên.",
      en: "This is the emotion you are avoiding calling by name."
    }
  },
  action: {
    upright: {
      vi: "Đây là hành động nên được ưu tiên.",
      en: "This is the action that should be prioritized."
    },
    reversed: {
      vi: "Đây là hành động đang bị trì hoãn một cách vô ích.",
      en: "This is an action that is being pointlessly delayed."
    }
  }
};

function getImpactSentence(perspective, orientation, language = "vi") {
  const pMap = IMPACT_VOICE[perspective] || IMPACT_VOICE.general;
  const oMap = pMap[orientation] || pMap.upright;
  return oMap[language] || oMap.vi;
}

/**
 * Tension text database
 */
export const TENSION_TEXTS = {
  TENSION_HIDDEN_BLOCK: {
    general: {
      vi: "Vấn đề không thiếu cơ hội, mà đang bị trì lại vì điều gì đó chưa được nhìn thẳng.",
      en: "The issue is not a lack of opportunities, but rather being held back because something isn't being faced directly."
    },
    love: {
      vi: "Cảm xúc giữa hai người không thiếu, chỉ đang bị che bởi điều chưa ai chịu nói ra.",
      en: "There is no lack of feelings between you two, they are just obscured by things that no one has spoken aloud."
    },
    career: {
      vi: "Công việc không thiếu tiềm năng, chỉ đang bị chặn bởi một điều bạn chưa muốn đối diện.",
      en: "Your work does not lack potential, it is just blocked by something you haven't wanted to face."
    },
    money: {
      vi: "Tài chính không thiếu cách gỡ, chỉ đang bị trì trệ vì có khoản chi tiêu chưa được kiểm soát thực tế.",
      en: "Finance is not without a way out, it is just stagnant because expenses haven't been practically controlled."
    },
    family: {
      vi: "Gia đình không thiếu sự gắn kết, chỉ là mâu thuẫn đang âm ỉ vì chưa ai chịu mở lời trước.",
      en: "The family does not lack connection, it's just that conflict is simmering because no one has spoken first."
    },
    feelings: {
      vi: "Nội tâm bạn đang có xung đột lớn, mệt mỏi tích tụ vì bạn chưa chịu thừa nhận cảm xúc thật.",
      en: "You have a major internal conflict; fatigue has built up because you haven't admitted your true feelings."
    },
    action: {
      vi: "Nỗ lực hành động đang bị cản trở bởi sự trì hoãn hoặc e ngại thay đổi của bản thân.",
      en: "Your efforts to act are being hindered by your own procrastination or fear of change."
    }
  },
  TENSION_OVERTHINKING: {
    general: {
      vi: "Bạn đang nghĩ nhiều hơn cảm, khiến mọi thứ căng trong đầu hơn ngoài thực tế.",
      en: "You are thinking more than feeling, making things more tense in your head than in reality."
    },
    love: {
      vi: "Bạn đang phân tích cảm xúc quá nhiều thay vì cảm nhận thật.",
      en: "You are analyzing emotions too much instead of truly feeling them."
    },
    career: {
      vi: "Bạn đang lăn tăn quá nhiều với những việc chưa chắc đã xảy ra.",
      en: "You are worrying too much about things that might not even happen."
    },
    money: {
      vi: "Sự lo lắng thái quá về tiền bạc đang cản trở bạn đưa ra các quyết định tài chính hợp lý.",
      en: "Excessive worry about money is preventing you from making rational financial decisions."
    },
    family: {
      vi: "Những suy diễn và phán xét trong đầu đang làm khoảng cách giữa các thành viên xa hơn.",
      en: "Speculations and judgments in your mind are widening the distance between family members."
    },
    feelings: {
      vi: "Đầu óc bạn đang quá tải vì cố phân tích và dán nhãn cho mọi cảm xúc hiện tại.",
      en: "Your mind is overloaded trying to analyze and label every current emotion."
    },
    action: {
      vi: "Sự do dự và phân tích quá nhiều phương án đang khiến bạn dậm chân tại chỗ.",
      en: "Hesitation and over-analyzing too many options are keeping you stationary."
    }
  },
  TENSION_STABILITY_FOCUS: {
    general: {
      vi: "Câu chuyện đang xoay quanh việc giữ ổn định hơn là tìm điều mới.",
      en: "The story revolves around maintaining stability rather than seeking something new."
    },
    love: {
      vi: "Mối quan hệ đang cần một nền tảng chắc hơn là cảm xúc bùng nổ.",
      en: "The relationship needs a solid foundation rather than explosive emotions."
    },
    career: {
      vi: "Công việc đang cần bạn giữ nhịp ổn định hơn là bứt phá vội.",
      en: "Your work needs you to maintain a steady rhythm rather than rushing to break through."
    },
    money: {
      vi: "Tiết kiệm và bảo vệ nguồn lực đang là ưu tiên hàng đầu của bạn lúc này.",
      en: "Saving and protecting resources is your top priority right now."
    },
    family: {
      vi: "Gia đình cần sự ổn định thực tế và trách nhiệm hơn là những lời nói suông.",
      en: "The family needs practical stability and responsibility rather than empty words."
    },
    feelings: {
      vi: "Nội tâm bạn đang tìm kiếm cảm giác an toàn và được che chở hơn là những thử thách.",
      en: "Your inner self is seeking a sense of safety and shelter rather than challenges."
    },
    action: {
      vi: "Hành động cần sự kiên trì, từng bước vững chắc thay vì nhảy vọt mạo hiểm.",
      en: "Actions require persistence, solid steps rather than risky leaps."
    }
  },
  TENSION_EMOTION_FOCUS: {
    general: {
      vi: "Cảm xúc đang là yếu tố chi phối chính trong tình huống này.",
      en: "Emotion is the main dominating factor in this situation."
    },
    love: {
      vi: "Cảm xúc thật đang lớn hơn những gì bạn thể hiện ra ngoài.",
      en: "True feelings are much stronger than what you are showing outwardly."
    },
    career: {
      vi: "Cảm xúc cá nhân đang ảnh hưởng nhiều đến cách bạn nhìn công việc.",
      en: "Personal emotions are heavily affecting the way you view your work."
    },
    money: {
      vi: "Việc chi tiêu đang bị dẫn dắt bởi cảm xúc nhất thời nhiều hơn là lý trí.",
      en: "Spending is driven by temporary emotions rather than reason."
    },
    family: {
      vi: "Sự nhạy cảm và tình thương yêu sâu sắc đang cần được thể hiện đúng cách.",
      en: "Sensitivity and deep love need to be expressed in the right way."
    },
    feelings: {
      vi: "Lòng bạn đang dâng trào nhiều cảm xúc phức tạp, cần được xoa dịu.",
      en: "Your heart is overflowing with complex emotions that need to be soothed."
    },
    action: {
      vi: "Mọi quyết định hành động nên xuất phát từ sự thấu hiểu và đồng cảm chân thành.",
      en: "Every action decision should stem from understanding and sincere empathy."
    }
  },
  TENSION_ACTION_ENERGY: {
    general: {
      vi: "Năng lượng hành động đang rất mạnh, chỉ cần một hướng rõ để dùng đúng chỗ.",
      en: "The energy of action is very strong; you just need a clear direction to apply it."
    },
    love: {
      vi: "Cảm xúc đang thúc bạn hành động nhanh, cần chọn đúng thời điểm.",
      en: "Feelings are pushing you to act quickly; you need to choose the right moment."
    },
    career: {
      vi: "Bạn đang có động lực lớn, chỉ cần chọn đúng việc để dồn sức vào.",
      en: "You have great motivation; you just need to choose the right task to focus on."
    },
    money: {
      vi: "Cơ hội gia tăng thu nhập đang mở ra, cần hành động quyết đoán để nắm giữ.",
      en: "Opportunities to increase income are opening up; decisive action is needed to seize them."
    },
    family: {
      vi: "Gia đình cần những bước chuyển dịch hoặc thay đổi không gian sống tích cực.",
      en: "The family needs dynamic shifts or positive changes in living space."
    },
    feelings: {
      vi: "Bạn đang tràn trề nhiệt huyết và sẵn sàng bùng nổ, hãy điều hướng nó hợp lý.",
      en: "You are full of enthusiasm and ready to burst; direct it reasonably."
    },
    action: {
      vi: "Hãy hành động ngay lập tức, sự chần chừ sẽ làm mất đi thời cơ vàng.",
      en: "Take action immediately; hesitation will lose the golden window."
    }
  },
  TENSION_MIXED_SIGNAL: {
    general: {
      vi: "Bạn có khả năng đi tiếp, nhưng đang bị kẹt ở cách phản ứng hoặc niềm tin hiện tại.",
      en: "You have the ability to move forward, but you are stuck in your current reaction or belief."
    },
    love: {
      vi: "Cả hai đều có điểm tốt, nhưng cách phản ứng hiện tại đang cản sự kết nối.",
      en: "Both of you have good points, but your current reactions are blocking the connection."
    },
    career: {
      vi: "Bạn đủ năng lực, nhưng cách phản ứng với áp lực đang cản bạn tiến.",
      en: "You are competent enough, but your way of reacting to pressure is hindering your progress."
    },
    money: {
      vi: "Nguồn tài chính có triển vọng nhưng thói quen cũ đang cản trở sự tích lũy.",
      en: "Financial resources look promising, but old habits are hindering accumulation."
    },
    family: {
      vi: "Mọi người đều muốn hòa hợp, nhưng những định kiến cũ đang tạo khoảng cách.",
      en: "Everyone wants harmony, but old prejudices are creating distance."
    },
    feelings: {
      vi: "Cảm xúc của bạn đang mâu thuẫn giữa mong muốn tự do và nhu cầu an toàn.",
      en: "Your emotions are conflicted between the desire for freedom and the need for safety."
    },
    action: {
      vi: "Bạn muốn tiến hành nhưng nỗi sợ thất bại đang giữ chân bạn lại.",
      en: "You want to proceed, but the fear of failure is holding you back."
    }
  },
  TENSION_BIG_LESSON: {
    general: {
      vi: "Tình huống này chứa một bài học lớn hơn vẻ ngoài của nó.",
      en: "This situation contains a lesson larger than it appears outwardly."
    },
    love: {
      vi: "Đây là giai đoạn học một bài học quan trọng về cách yêu và được yêu.",
      en: "This is a stage to learn an important lesson about how to love and be loved."
    },
    career: {
      vi: "Đây là giai đoạn định hình lại cách bạn nhìn về sự nghiệp.",
      en: "This is a phase to reshape how you view your career."
    },
    money: {
      vi: "Bài học về cách trân trọng giá trị và quản lý tài sản lâu dài đang hiển lộ.",
      en: "The lesson of appreciating value and managing long-term assets is manifesting."
    },
    family: {
      vi: "Sự kiện này là cơ hội để chữa lành những tổn thương thế hệ trong gia đình.",
      en: "This event is an opportunity to heal generational wounds within the family."
    },
    feelings: {
      vi: "Trải nghiệm này thúc đẩy bạn trưởng thành vượt bậc về nhận thức tâm hồn.",
      en: "This experience drives you to grow mature in spiritual awareness."
    },
    action: {
      vi: "Hãy hành động như một phiên bản trưởng thành và tự chịu trách nhiệm tối đa.",
      en: "Act as a mature version of yourself and take maximum responsibility."
    }
  },
  TENSION_EXTERNAL_INFLUENCE: {
    general: {
      vi: "Người khác hoặc hoàn cảnh bên ngoài đang ảnh hưởng nhiều đến quyết định của bạn.",
      en: "Others or external circumstances are heavily influencing your decisions."
    },
    love: {
      vi: "Ý kiến hoặc phản ứng của người khác đang ảnh hưởng đến cách bạn nhìn mối quan hệ.",
      en: "Others' opinions or reactions are affecting how you view the relationship."
    },
    career: {
      vi: "Người xung quanh hoặc môi trường làm việc đang ảnh hưởng nhiều đến bạn.",
      en: "People around you or the working environment are heavily affecting you."
    },
    money: {
      vi: "Biến động thị trường hoặc lời khuyên của người khác đang làm bạn phân tâm.",
      en: "Market fluctuations or advice from others is distracting you."
    },
    family: {
      vi: "Áp lực từ họ hàng hoặc dư luận xã hội đang đè nặng lên gia đình bạn.",
      en: "Pressure from relatives or public opinion is weighing on your family."
    },
    feelings: {
      vi: "Cảm xúc của bạn đang dễ bị cuốn theo tâm trạng của những người xung quanh.",
      en: "Your emotions are easily swept away by the moods of those around you."
    },
    action: {
      vi: "Cần tách bạch ý kiến đám đông để hành động độc lập theo tiếng nói bên trong.",
      en: "Separate crowd opinions to act independently based on your inner voice."
    }
  },
  TENSION_NEUTRAL_TRANSITION: {
    general: {
      vi: "Bạn đang ở giai đoạn cần rõ điều gì nên giữ và điều gì nên buông.",
      en: "You are at a stage where you need to be clear about what to keep and what to let go."
    },
    love: {
      vi: "Mối quan hệ đang ở giai đoạn chuyển tiếp, cần thời gian để rõ hướng.",
      en: "The relationship is in a transitional phase; time is needed to clarify the path."
    },
    career: {
      vi: "Công việc đang ở giai đoạn chuyển tiếp, chưa cần vội quyết định lớn.",
      en: "Work is in a transitional phase; no need to rush into major decisions."
    },
    money: {
      vi: "Tài chính đang đi vào thế cân bằng tĩnh, hãy quan sát thêm trước khi đầu tư.",
      en: "Finance is entering a static equilibrium; observe more before investing."
    },
    family: {
      vi: "Không gian gia đình đang có sự lắng xuống để chuẩn bị cho những thay đổi mới.",
      en: "The family space is quietening down to prepare for new changes."
    },
    feelings: {
      vi: "Cảm xúc đang tạm lắng dịu, một trạng thái bình yên trung dung đang trở lại.",
      en: "Emotions are temporarily calming; a neutral peaceful state is returning."
    },
    action: {
      vi: "Chưa phải lúc hành động mạnh mẽ, hãy tiếp tục tích lũy và chờ thời cơ.",
      en: "It is not the time for aggressive action; continue accumulating and wait for opportunities."
    }
  }
};

function renderTensionText(code, perspective, language = "vi") {
  const tMap = TENSION_TEXTS[code] || TENSION_TEXTS.TENSION_NEUTRAL_TRANSITION;
  const pMap = tMap[perspective] || tMap.general;
  return pMap[language] || pMap.vi;
}

/**
 * Scoring Tension System
 */
export function pickMainTension(cards, metrics, perspective, language = "vi") {
  const safeMetrics = metrics || computePatternMetrics(cards);
  const candidates = [];

  if (safeMetrics.reversedRatio >= 0.4) {
    let score = 30;
    if (safeMetrics.blockCount > safeMetrics.supportCount) score += 10;
    if (safeMetrics.reversedRatio >= 0.6) score += 15;
    candidates.push({ code: "TENSION_HIDDEN_BLOCK", score });
  }

  if (safeMetrics.dominantSuit === "Swords" && safeMetrics.dominantSuitRatio >= 0.4) {
    let score = 25;
    if (safeMetrics.total >= 5 && safeMetrics.dominantSuitRatio >= 0.6) score += 10;
    candidates.push({ code: "TENSION_OVERTHINKING", score });
  }

  if (safeMetrics.dominantSuit === "Pentacles" && safeMetrics.dominantSuitRatio >= 0.4) {
    let score = 25;
    if (safeMetrics.total >= 5 && safeMetrics.dominantSuitRatio >= 0.6) score += 10;
    candidates.push({ code: "TENSION_STABILITY_FOCUS", score });
  }

  if (safeMetrics.dominantSuit === "Cups" && safeMetrics.dominantSuitRatio >= 0.4) {
    let score = 25;
    if (safeMetrics.total >= 5 && safeMetrics.dominantSuitRatio >= 0.6) score += 10;
    candidates.push({ code: "TENSION_EMOTION_FOCUS", score });
  }

  if (safeMetrics.dominantSuit === "Wands" && safeMetrics.dominantSuitRatio >= 0.4) {
    let score = 25;
    if (safeMetrics.total >= 5 && safeMetrics.dominantSuitRatio >= 0.6) score += 10;
    candidates.push({ code: "TENSION_ACTION_ENERGY", score });
  }

  if (safeMetrics.supportCount > 0 && safeMetrics.blockCount > 0) {
    let score = 20;
    if (safeMetrics.supportCount > safeMetrics.blockCount) score -= 10;
    candidates.push({ code: "TENSION_MIXED_SIGNAL", score });
  }

  if (safeMetrics.majorRatio >= 0.5) {
    let score = 35;
    if (safeMetrics.majorRatio >= 0.7) score += 15;
    candidates.push({ code: "TENSION_BIG_LESSON", score });
  }

  if (safeMetrics.courtRatio >= 0.3) {
    candidates.push({ code: "TENSION_EXTERNAL_INFLUENCE", score: 20 });
  }

  if (candidates.length === 0) {
    candidates.push({ code: "TENSION_NEUTRAL_TRANSITION", score: 10 });
  }

  candidates.sort((a, b) => b.score - a.score);
  const winner = candidates[0];
  return renderTensionText(winner.code, perspective, language);
}

/** Choose a template from the reading's seeded random generator. */
function pickTemplate(bank, rng) {
  return bank[Math.floor(rng() * bank.length)];
}

export const INTRO_BANK = {
  general: {
    vi: [
      "Trải bài này cho thấy bạn không thiếu cơ hội hay khả năng, vấn đề nằm ở cách bạn đang xử lý tình huống.",
      "Nhìn tổng thể, đây không phải giai đoạn quá xấu, chỉ là lúc cần một quyết định rõ ràng hơn.",
      "Bức tranh chung ở đây không nặng nề như bạn nghĩ, nhưng cần bạn chủ động hơn một chút.",
      "Đây là giai đoạn cần chọn lọc thay vì ôm đồm mọi thứ cùng lúc.",
      "Trải bài này phản ánh một tình huống đang chờ bạn định hướng rõ hơn là chờ vận may."
    ],
    en: [
      "This spread shows that you do not lack opportunities or capabilities; the issue lies in how you handle the situation.",
      "Overall, this is not a bad phase, just a time when a clearer decision is needed.",
      "The general picture here is not as heavy as you think, but it requires you to be a bit more proactive.",
      "This is a stage where you need to filter and select rather than taking on everything at once.",
      "This spread reflects a situation waiting for you to guide it clearly rather than waiting for luck."
    ]
  },
  love: {
    vi: [
      "Trải bài này không cho thấy một biến cố quá lớn, mà giống như bạn đang cần nhìn lại cảm xúc thật của mình.",
      "Nhìn chung, mối quan hệ này đang ở giai đoạn cần sự rõ ràng hơn là cần thêm thời gian chờ đợi.",
      "Đây là lúc cảm xúc và hành động cần đi cùng nhau hơn là chỉ nghĩ trong đầu.",
      "Bức tranh tình cảm ở đây cho thấy cả hai đều có phần đúng, chỉ thiếu một cuộc nói chuyện thẳng.",
      "Trải bài này gợi ý rằng cảm xúc bạn đang có xứng đáng được nhìn nhận rõ ràng hơn."
    ],
    en: [
      "This spread does not show a major crisis, but rather that you need to look back at your true feelings.",
      "Generally, this relationship is at a stage that needs clarity rather than more waiting time.",
      "This is a time when feelings and actions need to go together rather than just staying in your head.",
      "The romantic picture here shows both sides have point, only lacking a direct conversation.",
      "This spread suggests that the emotions you have deserve to be recognized more clearly."
    ]
  },
  career: {
    vi: [
      "Nhìn tổng thể, đây không phải giai đoạn khủng hoảng mà là lúc cần điều chỉnh cách bạn đang làm việc.",
      "Công việc của bạn đang không thiếu cơ hội, chỉ thiếu một hướng đi rõ ràng để dồn sức vào.",
      "Đây là giai đoạn cần chọn ưu tiên đúng hơn là cố làm tất cả mọi thứ.",
      "Bức tranh công việc ở đây cho thấy bạn đủ năng lực, chỉ cần điều chỉnh cách tiếp cận.",
      "Trải bài này gợi ý rằng đây là lúc nên nhìn lại nhịp làm việc trước khi quyết định điều lớn."
    ],
    en: [
      "Overall, this is not a crisis phase, but rather a time when you need to adjust how you work.",
      "Your work is not short of opportunities, only lacking a clear direction to focus on.",
      "This is a stage where you need to choose the right priority rather than trying to do everything.",
      "The work picture here shows you are competent enough, just need to adjust your approach.",
      "This spread suggests that this is a time to look back at your work rhythm before deciding on big things."
    ]
  },
  money: {
    vi: [
      "Tình hình tài chính của bạn đang phản ánh trực tiếp thói quen chi tiêu hàng ngày.",
      "Đây là giai đoạn cần quản lý chặt chẽ dòng tiền hơn là tìm kiếm lợi nhuận nhanh.",
      "Bức tranh tài lộc cho thấy bạn đang đứng trước những lựa chọn đầu tư cần sự tỉnh táo.",
      "Hãy kiên nhẫn tích lũy, các cơ hội gia tăng tài sản sẽ dần tự rõ ràng.",
      "Trải bài khuyên bạn nên kiểm soát rủi ro trước khi nghĩ đến việc mở rộng quy mô kinh doanh."
    ],
    en: [
      "Your financial situation directly reflects your daily spending habits.",
      "This is a stage where tight cash flow management is needed rather than seeking quick profits.",
      "The wealth picture shows you are facing investment options that require alertness.",
      "Be patient in accumulating; opportunities to increase assets will gradually clarify.",
      "The spread advises you to control risks before thinking about expanding business scale."
    ]
  },
  family: {
    vi: [
      "Trải bài gia đình cho thấy sự gắn kết đang cần được xây dựng lại từ những hành động nhỏ.",
      "Không khí trong nhà đang chịu ảnh hưởng bởi những suy nghĩ chưa được nói ra.",
      "Đây là giai đoạn cần sự thấu hiểu và bao dung giữa các thành viên.",
      "Mọi chuyện trong gia đình sẽ êm đẹp nếu mỗi người bớt đi một chút cái tôi.",
      "Bức tranh gia đạo gợi ý đây là lúc bạn nên dành nhiều thời gian hơn cho người thân."
    ],
    en: [
      "The family reading shows that connection needs to be rebuilt from small actions.",
      "The atmosphere at home is influenced by unspoken thoughts.",
      "This is a stage that requires understanding and tolerance between family members.",
      "Everything in the family will be fine if each person reduces their ego a bit.",
      "The domestic picture suggests this is the time you should spend more time with relatives."
    ]
  },
  feelings: {
    vi: [
      "Trạng thái tinh thần của bạn đang phản chiếu trực tiếp những áp lực chưa được giải tỏa.",
      "Nội tâm bạn đang cần một khoảng lặng thật sự để lắng nghe chính mình.",
      "Hãy tôn trọng mọi cảm xúc hiện tại, kể cả những nỗi buồn hay sự mệt mỏi.",
      "Bức tranh cảm xúc cho thấy bạn đang tự tạo áp lực cho mình nhiều hơn mức cần thiết.",
      "Đây là giai đoạn thích hợp để kết nối sâu sắc với thế giới nội tâm của bạn."
    ],
    en: [
      "Your mental state directly reflects unreleased pressures.",
      "Your inner self is in need of a true pause to listen to yourself.",
      "Respect all current emotions, including sadness or fatigue.",
      "The emotional picture shows you are putting more pressure on yourself than necessary.",
      "This is a suitable stage to connect deeply with your inner world."
    ]
  },
  action: {
    vi: [
      "Hành động quyết đoán vào lúc này sẽ tạo nên bước ngoặt lớn cho tình huống.",
      "Đây không phải là lúc chỉ lên kế hoạch, hãy bắt tay vào thực hiện ngay.",
      "Bức tranh hành động khuyên bạn nên đi từng bước vững chắc thay vì vội vã.",
      "Hãy chuẩn bị kỹ lưỡng mọi khía cạnh trước khi thực hiện bước đi tiếp theo.",
      "Trải bài gợi ý bạn cần một động lực mạnh mẽ hơn để phá vỡ sự trì trệ hiện tại."
    ],
    en: [
      "Decisive action at this moment will create a major turning point for the situation.",
      "This is not the time to just plan; start executing immediately.",
      "The action picture advises you to take solid steps instead of rushing.",
      "Prepare all aspects thoroughly before taking your next step.",
      "The spread suggests you need stronger motivation to break the current stagnation."
    ]
  }
};

export const ADVICE_BANK = {
  general: {
    vi: [
      "Hãy chậm lại một nhịp, nhìn rõ điều đang lặp lại, rồi mới quyết định bước tiếp theo.",
      "Đôi khi im lặng quan sát thêm một chút sẽ tốt hơn phản ứng ngay lúc nóng giận.",
      "Nếu còn phân vân, hãy liệt kê rõ điều gì thực sự quan trọng nhất đối với bạn.",
      "Hãy tìm kiếm lời khuyên từ một người đi trước có kinh nghiệm và khách quan.",
      "Hãy cho bản thân thêm thời gian nghỉ ngơi để phục hồi năng lượng trước khi tiếp tục."
    ],
    en: [
      "Slow down a bit, see clearly what is repeating, then decide on the next step.",
      "Sometimes silently observing a bit more is better than reacting in anger.",
      "If still hesitant, list clearly what is truly most important to you.",
      "Seek advice from an experienced and objective mentor.",
      "Give yourself more rest time to recover energy before continuing."
    ]
  },
  love: {
    vi: [
      "Đừng cố đoán suy nghĩ của người kia quá nhiều, một cuộc nói chuyện rõ ràng sẽ có ích hơn việc tự suy diễn.",
      "Hãy cho bản thân và cả người kia thêm thời gian trước khi đưa ra quyết định lớn về mối quan hệ.",
      "Nếu còn phân vân, hãy hỏi lại chính mình điều gì thực sự quan trọng trong mối quan hệ này.",
      "Thử bày tỏ cảm xúc thật một cách nhẹ nhàng, thay vì chờ người khác tự hiểu.",
      "Đôi khi im lặng quan sát thêm một chút sẽ tốt hơn phản ứng ngay lúc cảm xúc còn dâng cao."
    ],
    en: [
      "Do not try to guess the other person's thoughts too much; a clear conversation will be more useful than self-speculation.",
      "Give yourself and the other person more time before making major decisions about the relationship.",
      "If still hesitating, ask yourself what is truly important in this relationship.",
      "Try to express your true feelings gently instead of waiting for others to automatically understand.",
      "Sometimes silently observing a bit more is better than reacting when emotions are high."
    ]
  },
  career: {
    vi: [
      "Việc cần làm trước mắt là chọn một ưu tiên rõ ràng và dồn sức vào đó, thay vì tản năng lượng ra nhiều việc cùng lúc.",
      "Hãy dành thời gian liệt kê điều gì thật sự quan trọng trong công việc lúc này trước khi quyết định bước tiếp.",
      "Đừng vội đưa ra quyết định lớn khi đang mệt, hãy chọn thời điểm đầu óc tỉnh táo hơn.",
      "Một cuộc trò chuyện thẳng với người có liên quan sẽ hữu ích hơn là tự suy đoán một mình.",
      "Hãy thử chia nhỏ mục tiêu công việc thành từng bước cụ thể để dễ theo dõi tiến độ."
    ],
    en: [
      "The immediate thing to do is to choose a clear priority and focus on it, rather than spreading your energy across multiple tasks.",
      "Take time to list what is truly important in your work right now before deciding on the next step.",
      "Do not rush to make big decisions when tired; choose a time when your mind is clearer.",
      "A straight talk with the person involved will be more useful than speculating alone.",
      "Try breaking down work goals into specific steps for easy progress tracking."
    ]
  },
  money: {
    vi: [
      "Trước khi ra quyết định tài chính lớn, hãy dành thêm thời gian kiểm tra lại thông tin.",
      "Hãy lập bảng thu chi chi tiết và cắt bỏ những khoản không thực sự cần thiết lúc này.",
      "Tránh các lời mời gọi đầu tư cam kết lợi nhuận cao nhưng thiếu cơ sở thực tế.",
      "Hãy tập trung thanh toán các khoản nợ ngắn hạn trước khi nghĩ đến việc đầu tư mới.",
      "Dành một phần nhỏ tích lũy làm quỹ dự phòng khẩn cấp là việc nên làm ngay."
    ],
    en: [
      "Before making a major financial decision, take some extra time to verify information.",
      "Make a detailed income/expense sheet and cut off unnecessary items right now.",
      "Avoid investment invitations promising high returns but lacking realistic grounds.",
      "Focus on clearing short-term debts before thinking about new investments.",
      "Setting aside a small accumulation as an emergency fund is something to do immediately."
    ]
  },
  family: {
    vi: [
      "Hãy chọn thời điểm bình tĩnh để nói chuyện thẳng, thay vì để mọi thứ tích tụ thêm.",
      "Hãy lắng nghe quan điểm của người thân bằng thái độ bao dung và tôn trọng.",
      "Một bữa tối chung hoặc hoạt động gắn kết nhỏ sẽ giúp làm mềm không khí căng thẳng.",
      "Đừng để những bất hòa bên ngoài ảnh hưởng đến sự bình yên vốn có trong gia đình.",
      "Hãy chủ động bày tỏ sự quan tâm và giúp đỡ người thân từ những hành động cụ thể."
    ],
    en: [
      "Choose a calm moment to speak directly rather than letting things pile up.",
      "Listen to your relative's views with a tolerant and respectful attitude.",
      "A shared dinner or a small bonding activity will help soften the tense atmosphere.",
      "Do not let external disagreements affect the inherent peace of the family.",
      "Proactively express care and help relatives through concrete actions."
    ]
  },
  feelings: {
    vi: [
      "Hãy cho phép bản thân được yếu lòng và khóc nếu cần, đừng cố gồng mình quá mức.",
      "Hãy viết nhật ký cảm xúc mỗi ngày để giải tỏa những suy nghĩ hỗn độn trong đầu.",
      "Dành thời gian hòa mình vào thiên nhiên hoặc thực hành thiền định để tìm lại sự bình yên.",
      "Hãy học cách nói lời từ chối với những yêu cầu làm tổn hao năng lượng tinh thần của bạn.",
      "Hãy tự thưởng cho bản thân một ngày nghỉ ngơi trọn vẹn và không suy nghĩ về công việc."
    ],
    en: [
      "Allow yourself to be vulnerable and cry if needed; do not push yourself too hard.",
      "Write an emotional journal daily to release chaotic thoughts in your head.",
      "Spend time immersing in nature or practicing meditation to find peace again.",
      "Learn to say no to requests that drain your spiritual energy.",
      "Reward yourself with a day of complete rest without thinking about work."
    ]
  },
  action: {
    vi: [
      "Hãy bắt tay vào làm việc nhỏ nhất ngay bây giờ, đà hành động sẽ cuốn trôi sự trì trệ.",
      "Lập danh sách việc cần làm trong ngày và kỷ luật thực hiện theo đúng kế hoạch.",
      "Hãy loại bỏ các yếu tố gây mất tập trung xung quanh bạn trước khi bắt đầu làm việc.",
      "Tìm một người đồng hành cùng cam kết hành động để đôn đốc tiến độ lẫn nhau.",
      "Hãy tự thưởng cho bản thân sau khi hoàn thành mỗi cột mốc công việc nhỏ."
    ],
    en: [
      "Start working on the smallest task right now; momentum will wash away stagnation.",
      "Make a daily to-do list and disciplinedly execute according to plan.",
      "Eliminate distractions around you before starting work.",
      "Find a partner committed to action to monitor progress mutually.",
      "Reward yourself after completing each small milestone."
    ]
  }
};

function deriveSummarySeed(drawnCards, spreadPresetId, perspective, language, question, customPositions = null) {
  const cleanCustom = Array.isArray(customPositions)
    ? customPositions.map((p) => (typeof p === 'string' ? p.trim() : '')).filter(Boolean)
    : [];
  const basePayload = {
    spreadPresetId,
    perspective,
    language,
    question,
    cards: drawnCards.map(card => [card.id ?? card.name, card.orientation || "upright"]),
  };
  if (cleanCustom.length > 0) {
    basePayload.customPositions = cleanCustom;
  }
  const seedInput = JSON.stringify(basePayload);
  let hash = 2166136261;
  for (let index = 0; index < seedInput.length; index += 1) {
    hash ^= seedInput.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Classical Golden Dawn / Astrological Element Correspondences
 * Major Arcana 0..21 + Minor Arcana Suits
 */
export const MAJOR_ARCANA_ELEMENTS = {
  0: "Air",    // The Fool (Uranus / Air)
  1: "Air",    // The Magician (Mercury)
  2: "Water",  // The High Priestess (Moon)
  3: "Earth",  // The Empress (Venus)
  4: "Fire",   // The Emperor (Aries)
  5: "Earth",  // The Hierophant (Taurus)
  6: "Air",    // The Lovers (Gemini)
  7: "Water",  // The Chariot (Cancer)
  8: "Fire",   // Strength (Leo)
  9: "Earth",  // The Hermit (Virgo)
  10: "Fire",  // Wheel of Fortune (Jupiter)
  11: "Air",   // Justice (Libra)
  12: "Water", // The Hanged Man (Neptune / Water)
  13: "Water", // Death (Scorpio)
  14: "Fire",  // Temperance (Sagittarius)
  15: "Earth", // The Devil (Capricorn)
  16: "Fire",  // The Tower (Mars)
  17: "Air",   // The Star (Aquarius)
  18: "Water", // The Moon (Pisces)
  19: "Fire",  // The Sun (Sun)
  20: "Fire",  // Judgement (Pluto / Fire)
  21: "Earth"  // The World (Saturn / Earth)
};

export const SUIT_TO_ELEMENT = {
  wands: "Fire",
  cups: "Water",
  swords: "Air",
  pentacles: "Earth",
  coins: "Earth",
  disks: "Earth"
};

export const ELEMENT_METADATA = {
  Fire: {
    key: "Fire",
    vi: "Lửa (Hỏa)",
    en: "Fire",
    shortVi: "Lửa",
    icon: "🔥",
    domainVi: "ý chí, nhiệt huyết, hành động khởi xướng",
    domainEn: "willpower, passion, decisive initiative"
  },
  Water: {
    key: "Water",
    vi: "Nước (Thủy)",
    en: "Water",
    shortVi: "Nước",
    icon: "💧",
    domainVi: "cảm xúc, trực giác, sự gắn kết nội tâm",
    domainEn: "emotion, intuition, relational receptivity"
  },
  Air: {
    key: "Air",
    vi: "Khí (Phong)",
    en: "Air",
    shortVi: "Khí",
    icon: "🌬️",
    domainVi: "tư duy logic, giao tiếp, phân tích sự thật",
    domainEn: "intellect, communication, objective clarity"
  },
  Earth: {
    key: "Earth",
    vi: "Đất (Thổ)",
    en: "Earth",
    shortVi: "Đất",
    icon: "🌿",
    domainVi: "thực thi cụ thể, nguồn lực vật chất, độ bền",
    domainEn: "tangible execution, material resources, grounding"
  }
};

const MAJOR_NAME_TO_NUMBER = [
  [/\bfool\b/i, 0],
  [/\bmagician\b/i, 1],
  [/\bhigh priestess\b|\bpriestess\b/i, 2],
  [/\bempress\b/i, 3],
  [/\bemperor\b/i, 4],
  [/\bhierophant\b/i, 5],
  [/\blovers\b/i, 6],
  [/\bchariot\b/i, 7],
  [/\bstrength\b/i, 8],
  [/\bhermit\b/i, 9],
  [/\bwheel\b/i, 10],
  [/\bjustice\b/i, 11],
  [/\bhanged man\b/i, 12],
  [/\bdeath\b/i, 13],
  [/\btemperance\b/i, 14],
  [/\bdevil\b/i, 15],
  [/\btower\b/i, 16],
  [/\bstar\b/i, 17],
  [/\bmoon\b/i, 18],
  [/\bsun\b/i, 19],
  [/\bjudg(?:e)?ment\b/i, 20],
  [/\bworld\b/i, 21]
];

/**
 * Resolve classical Golden Dawn element ('Fire' | 'Water' | 'Air' | 'Earth' | null) for any Tarot card.
 */
export function resolveCardElement(card) {
  if (!card || typeof card !== "object") return null;

  if (typeof card.suit === "string" && card.suit.trim()) {
    const bySuit = SUIT_TO_ELEMENT[card.suit.trim().toLowerCase()];
    if (bySuit) return bySuit;
  }

  const idStr = typeof card.id === "string" ? card.id.trim().toLowerCase() : "";
  if (idStr) {
    const majorIdMatch = idStr.match(/^major-(\d{1,2})$/);
    if (majorIdMatch) {
      const num = Number(majorIdMatch[1]);
      if (num in MAJOR_ARCANA_ELEMENTS) return MAJOR_ARCANA_ELEMENTS[num];
    }
    for (const [suitKey, elem] of Object.entries(SUIT_TO_ELEMENT)) {
      if (idStr.startsWith(`${suitKey}-`)) return elem;
    }
  }

  const isMajor =
    card.arcana === "Major" ||
    (typeof card.arcana === "string" && card.arcana.toLowerCase() === "major") ||
    idStr.startsWith("major-");

  if (isMajor) {
    const candidateNum = Number.isInteger(card.number)
      ? card.number
      : Number.isInteger(card.rank)
        ? card.rank
        : null;
    if (candidateNum !== null && candidateNum in MAJOR_ARCANA_ELEMENTS) {
      return MAJOR_ARCANA_ELEMENTS[candidateNum];
    }
  }

  const nameStr = typeof card.name === "string" ? card.name.trim() : "";
  if (nameStr) {
    const suitNameMatch = nameStr.match(/\bof\s+(wands|cups|swords|pentacles|coins|disks)\b/i);
    if (suitNameMatch) {
      return SUIT_TO_ELEMENT[suitNameMatch[1].toLowerCase()] || null;
    }
    for (const [pattern, majorNum] of MAJOR_NAME_TO_NUMBER) {
      if (pattern.test(nameStr)) {
        return MAJOR_ARCANA_ELEMENTS[majorNum];
      }
    }
  }

  if (!card.suit && Number.isInteger(card.number) && card.number in MAJOR_ARCANA_ELEMENTS) {
    return MAJOR_ARCANA_ELEMENTS[card.number];
  }

  return null;
}

/**
 * Classify pairwise Elemental Dignity between two elements.
 */
export function classifyElementalDignity(elemA, elemB, language = "vi") {
  if (!elemA || !elemB || !ELEMENT_METADATA[elemA] || !ELEMENT_METADATA[elemB]) {
    return null;
  }
  const isEn = language === "en";
  const pairKey = [elemA, elemB].sort().join("+");

  if (elemA === elemB) {
    const cautionsVi = {
      Fire: "Lưu ý tiết chế để tránh nóng vội, bốc đồng hoặc kiệt sức.",
      Water: "Lưu ý giữ ranh giới để tránh ngập trong cảm xúc hoặc nhạy cảm quá mức.",
      Air: "Lưu ý tránh suy nghĩ quá tải (overthinking) hoặc lời nói sắc lạnh.",
      Earth: "Lưu ý linh hoạt để tránh bảo thủ, trì trệ hoặc quá nặng tính vật chất."
    };
    const cautionsEn = {
      Fire: "Pace yourself to avoid impulsivity, friction, or burnout.",
      Water: "Keep healthy boundaries to avoid emotional overwhelm or escapism.",
      Air: "Guard against overthinking, analysis paralysis, or overly sharp critique.",
      Earth: "Stay adaptable so stability does not harden into rigidity or stagnation."
    };
    const meta = ELEMENT_METADATA[elemA];
    return {
      type: "identical",
      score: 2,
      badge: isEn
        ? "Identical Resonance (Amplified)"
        : "Cộng hưởng thuần nhất (Amplified)",
      description: isEn
        ? `Pure ${meta.en} amplification (${meta.domainEn}). ${cautionsEn[elemA]}`
        : `Khuếch đại mạnh năng lượng ${meta.shortVi} (${meta.domainVi}). ${cautionsVi[elemA]}`,
      caution: isEn ? cautionsEn[elemA] : cautionsVi[elemA]
    };
  }

  if (pairKey === "Air+Fire") {
    return {
      type: "friendly",
      score: 1,
      badge: isEn
        ? "Mutually Strengthening (Friendly)"
        : "Tương trợ đắc lực (Mutually Strengthening)",
      description: isEn
        ? "Fire + Air actively reinforce each other: clear strategy fans decisive action and momentum."
        : "Lửa gặp Khí tương trợ mạnh mẽ: tư duy sáng rõ tiếp oxy cho hành động quyết đoán và tốc độ bứt phá.",
      caution: null
    };
  }

  if (pairKey === "Earth+Water") {
    return {
      type: "friendly",
      score: 1,
      badge: isEn
        ? "Mutually Strengthening (Friendly)"
        : "Tương trợ đắc lực (Mutually Strengthening)",
      description: isEn
        ? "Water + Earth nourish each other: emotional sincerity grounds into fertile, lasting stability."
        : "Nước tưới Đất sinh trưởng bền vững: cảm xúc chân thành được nuôi dưỡng thành kết quả thực tế vững chắc.",
      caution: null
    };
  }

  if (pairKey === "Fire+Water") {
    return {
      type: "contrary",
      score: -1,
      badge: isEn
        ? "Contrary / Ill-Dignified (Weakening)"
        : "Xung khắc / Kiềm tỏa (Contrary / Ill-Dignified)",
      description: isEn
        ? "Fire + Water clash creates steam and hesitation: raw impulse collides with sensitive emotion, requiring conscious pacing."
        : "Lửa gặp Nước tạo hơi mù giằng co: nhiệt huyết muốn tiến nhanh va chạm với cảm xúc nhạy cảm, dễ gây do dự hoặc hụt hơi.",
      caution: isEn
        ? "Align emotional readiness before forcing rapid action."
        : "Cần thống nhất cảm xúc bên trong trước khi ép bản thân hành động gấp."
    };
  }

  if (pairKey === "Air+Earth") {
    return {
      type: "contrary",
      score: -1,
      badge: isEn
        ? "Contrary / Ill-Dignified (Weakening)"
        : "Xung khắc / Kiềm tỏa (Contrary / Ill-Dignified)",
      description: isEn
        ? "Air + Earth tension pits abstract ideas and ideals against rigid material constraints and practical limits."
        : "Khí gặp Đất đối nghịch giữa lý thuyết/kế hoạch trên giấy và giới hạn thực tế cứng nhắc, đòi hỏi cầu nối thực thi.",
      caution: isEn
        ? "Translate abstract plans into small, verifiable milestones."
        : "Hãy chuyển hóa ý tưởng thành từng bước kiểm chứng thực tế nhỏ."
    };
  }

  // Neutral / Mediated: Fire+Earth or Air+Water
  const isFireEarth = pairKey === "Earth+Fire";
  return {
    type: "neutral",
    score: 0,
    badge: isEn
      ? "Neutral / Mediated (Balanced)"
      : "Trung tính / Bổ khuyết (Neutral)",
    description: isEn
      ? isFireEarth
        ? "Fire + Earth coexist steadily: ambition channels into structured endurance without canceling out."
        : "Water + Air coexist neutrally: intuition and reason stand side-by-side, inviting mindful integration."
      : isFireEarth
        ? "Lửa đi cùng Đất trung tính ổn định: nhiệt huyết được đặt vào khuôn khổ thực tế mà không triệt tiêu nhau."
        : "Nước đi cùng Khí trung tính bổ khuyết: trực giác và lý trí song hành, mời gọi sự kết hợp tỉnh táo.",
    caution: null
  };
}

function buildMissingElementInsights(missingElements, totalCards, perspective, language) {
  if (totalCards < 2 || missingElements.length === 0) return [];
  const isEn = language === "en";
  const insights = [];

  for (const elem of missingElements) {
    const meta = ELEMENT_METADATA[elem];
    let message = "";
    if (elem === "Earth") {
      if (perspective === "career" || perspective === "money") {
        message = isEn
          ? "0 Earth in a career/finance reading: plenty of drive or ideas, but lacking a concrete execution plan, budget, or grounded timeline."
          : "Vắng nguyên tố Đất trong trải bài công việc/tài chính: không thiếu ý tưởng hoặc cảm xúc nhưng đang thiếu kế hoạch thực thi cụ thể, ngân sách rõ ràng và mốc đo lường thực tế.";
      } else {
        message = isEn
          ? "Missing Earth: anchor insights into tangible daily habits and practical commitments."
          : "Vắng nguyên tố Đất: cần neo các suy nghĩ/cảm xúc xuống hành động thực tế và cam kết cụ thể hàng ngày.";
      }
    } else if (elem === "Water") {
      if (perspective === "love" || perspective === "family" || perspective === "feelings") {
        message = isEn
          ? "0 Water in a relationship/emotional reading: energy leans overly rational or guarded—leave room for vulnerability and empathy."
          : "Vắng nguyên tố Nước trong trải bài tình cảm/gia đình: góc nhìn đang thiên về lý trí hoặc phòng vệ, cần mở lòng lắng nghe sự tổn thương và thấu cảm sâu hơn.";
      } else {
        message = isEn
          ? "Missing Water: remember to check intuition and emotional sustainable well-being alongside external goals."
          : "Vắng nguyên tố Nước: đừng quên lắng nghe trực giác và sự thoải mái tinh thần bên cạnh mục tiêu bề nổi.";
      }
    } else if (elem === "Air") {
      message = isEn
        ? "Missing Air: step back for objective perspective, clear boundaries, and direct communication."
        : "Vắng nguyên tố Khí: cần lùi lại một bước để nhìn nhận khách quan, đặt ranh giới rõ ràng và trao đổi thẳng thắn.";
    } else if (elem === "Fire") {
      message = isEn
        ? "Missing Fire: passive or reflective energy dominates—you will need a deliberate spark of initiative to move things forward."
        : "Vắng nguyên tố Lửa: năng lượng đang nghiêng về quan sát/chờ đợi, cần chủ động tạo cú hích khởi xướng để phá vỡ quán tính.";
    }

    insights.push({
      element: elem,
      elementLabel: isEn ? meta.en : meta.shortVi,
      icon: meta.icon,
      message
    });
  }

  return insights;
}

/**
 * Compute Pairwise & Golden Dawn Triad Elemental Dignities + Elemental Balance & Missing Elements.
 */
export function computeElementalDignities(cards, positions = [], options = {}) {
  const safeCards = Array.isArray(cards) ? cards.filter(Boolean) : [];
  const opts = typeof options === "string" ? { language: options } : (options || {});
  const language = opts.language === "en" ? "en" : "vi";
  const perspective = opts.perspective || "general";
  const isEn = language === "en";

  const counts = { Fire: 0, Water: 0, Air: 0, Earth: 0 };
  const percentages = { Fire: 0, Water: 0, Air: 0, Earth: 0 };

  if (safeCards.length === 0) {
    return {
      cardElements: [],
      pairs: [],
      triads: [],
      counts,
      percentages,
      dominantElement: null,
      missingElements: ["Fire", "Water", "Air", "Earth"],
      missingInsights: [],
      harmonyScore: 0,
      overallHarmony: "balanced",
      summaryText: "",
      promptDigest: ""
    };
  }

  const cardElements = safeCards.map((card, index) => {
    const element = resolveCardElement(card);
    if (element && element in counts) {
      counts[element] += 1;
    }
    const fallbackPos = isEn ? `Position ${index + 1}` : `Vị trí ${index + 1}`;
    const rawPos = Array.isArray(positions) ? positions[index] : null;
    const position = (typeof rawPos === "string" && rawPos.trim()) ? rawPos.trim() : fallbackPos;
    const meta = element ? ELEMENT_METADATA[element] : null;
    return {
      index,
      card,
      position,
      element,
      elementLabel: meta ? (isEn ? meta.en : meta.shortVi) : (isEn ? "Unknown" : "Chưa rõ"),
      icon: meta ? meta.icon : "✨"
    };
  });

  const totalResolved = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (totalResolved > 0) {
    for (const key of ["Fire", "Water", "Air", "Earth"]) {
      percentages[key] = Math.round((counts[key] / totalResolved) * 100);
    }
  }

  const maxElemCount = Math.max(...Object.values(counts));
  const dominantElement = maxElemCount > 0
    ? ["Fire", "Water", "Air", "Earth"].find((k) => counts[k] === maxElemCount) || null
    : null;

  const missingElements = ["Fire", "Water", "Air", "Earth"].filter((k) => counts[k] === 0);
  const missingInsights = buildMissingElementInsights(missingElements, safeCards.length, perspective, language);

  // Pairwise adjacent dignities
  const pairs = [];
  let harmonyScore = 0;

  for (let i = 0; i < cardElements.length - 1; i += 1) {
    const left = cardElements[i];
    const right = cardElements[i + 1];
    if (!left.element || !right.element) continue;

    const relation = classifyElementalDignity(left.element, right.element, language);
    if (!relation) continue;
    harmonyScore += relation.score;

    pairs.push({
      fromIndex: i,
      toIndex: i + 1,
      leftCard: left.card,
      rightCard: right.card,
      leftPosition: left.position,
      rightPosition: right.position,
      leftElement: left.element,
      rightElement: right.element,
      leftIcon: left.icon,
      rightIcon: right.icon,
      ...relation
    });
  }

  // Golden Dawn 3-Card Flanking Triads (flanking cards modify the center card)
  const triads = [];
  for (let i = 1; i < cardElements.length - 1; i += 1) {
    const left = cardElements[i - 1];
    const center = cardElements[i];
    const right = cardElements[i + 1];
    if (!left.element || !center.element || !right.element) continue;

    const relLeft = classifyElementalDignity(left.element, center.element, language);
    const relRight = classifyElementalDignity(center.element, right.element, language);
    const flankRel = classifyElementalDignity(left.element, right.element, language);

    const leftSupport = relLeft.type === "identical" || relLeft.type === "friendly";
    const rightSupport = relRight.type === "identical" || relRight.type === "friendly";
    const leftContrary = relLeft.type === "contrary";
    const rightContrary = relRight.type === "contrary";

    let status = "mixed-dignified";
    let label = "";
    let description = "";

    if (leftSupport && rightSupport) {
      status = "strongly-dignified";
      label = isEn ? "Well-Dignified Triad (Strongly Supported)" : "Tam hợp nâng đỡ mạnh (Well-Dignified)";
      description = isEn
        ? `${center.card.name} (${center.position}) is flanked by supportive ${left.element} & ${right.element}, allowing its core potential to express fully and constructively.`
        : `Lá trung tâm ${center.card.name} (${center.position}) được cả ${left.card.name} (${left.elementLabel}) lẫn ${right.card.name} (${right.elementLabel}) tiếp sức, giúp năng lượng cốt lõi phát huy trọn vẹn và thuận lợi.`;
    } else if (leftContrary && rightContrary) {
      status = "ill-dignified";
      label = isEn ? "Ill-Dignified Triad (Double Constraint)" : "Tam cung kiềm tỏa kép (Ill-Dignified)";
      description = isEn
        ? `${center.card.name} (${center.position}) is boxed in by contrary ${left.element} & ${right.element}, meaning its energy feels blocked or internalized unless consciously mediated.`
        : `Lá trung tâm ${center.card.name} (${center.position}) bị hai nguyên tố đối nghịch (${left.elementLabel} & ${right.elementLabel}) kẹp hai bên, khiến năng lượng dễ bị nén lại hoặc cản trở nếu không tháo gỡ chủ động.`;
    } else if (flankRel?.type === "contrary") {
      status = "flanks-neutralized";
      label = isEn ? "Flanking Forces Neutralized" : "Hai cánh đối kháng tự cân bằng";
      description = isEn
        ? `Flanking cards ${left.card.name} (${left.element}) and ${right.card.name} (${right.element}) are contrary to each other and cancel out, leaving ${center.card.name} (${center.position}) as the decisive pivot.`
        : `Hai lá kề bên (${left.card.name} - ${left.elementLabel} & ${right.card.name} - ${right.elementLabel}) xung khắc tự triệt tiêu lực kéo của nhau, đặt toàn bộ quyền quyết định vào lá trục giữa ${center.card.name} (${center.position}).`;
    } else {
      status = "mixed-dignified";
      label = isEn ? "Moderately Dignified Triad" : "Tam cung đan xen trợ lực & thử thách";
      description = isEn
        ? `${center.card.name} (${center.position}) receives mixed elemental input from ${left.element} and ${right.element}, blending partial momentum with practical adjustment.`
        : `Lá trung tâm ${center.card.name} (${center.position}) vừa nhận trợ lực vừa gặp lực điều chỉnh từ ${left.elementLabel} và ${right.elementLabel}, cần khéo léo dung hòa nhịp độ.`;
    }

    triads.push({
      indices: [i - 1, i, i + 1],
      centerIndex: i,
      centerCard: center.card,
      centerPosition: center.position,
      centerElement: center.element,
      flankElements: [left.element, right.element],
      status,
      label,
      description
    });
  }

  const overallHarmony = harmonyScore >= 1
    ? "harmonious"
    : harmonyScore <= -1
      ? "tense"
      : "balanced";

  const summaryParts = [];
  if (dominantElement) {
    const domMeta = ELEMENT_METADATA[dominantElement];
    summaryParts.push(
      isEn
        ? `Dominant element: ${domMeta.icon} ${domMeta.en} (${percentages[dominantElement]}% — ${domMeta.domainEn}).`
        : `Nguyên tố chủ đạo: ${domMeta.icon} ${domMeta.shortVi} (${percentages[dominantElement]}% — ${domMeta.domainVi}).`
    );
  }
  if (pairs.length > 0) {
    const friendlyCount = pairs.filter((p) => p.type === "friendly" || p.type === "identical").length;
    const contraryCount = pairs.filter((p) => p.type === "contrary").length;
    if (contraryCount > 0 && friendlyCount > 0) {
      summaryParts.push(
        isEn
          ? `Flow blends ${friendlyCount} reinforcing link(s) with ${contraryCount} contrary friction point(s).`
          : `Dòng chảy kết hợp ${friendlyCount} cặp tương trợ/cộng hưởng và ${contraryCount} điểm xung khắc cần hóa giải.`
      );
    } else if (contraryCount > 0) {
      summaryParts.push(
        isEn
          ? `${contraryCount} contrary elemental clash(es) signal internal friction that requires conscious mediation.`
          : `Xuất hiện ${contraryCount} cặp nguyên tố xung khắc báo hiệu sự giằng co nội tại cần chủ động điều tiết.`
      );
    } else if (friendlyCount > 0) {
      summaryParts.push(
        isEn
          ? `Adjacent cards flow harmoniously (${friendlyCount} supportive elemental link(s)).`
          : `Các lá bài liền kề nâng đỡ nhau thuận chiều (${friendlyCount} cặp tương trợ/cộng hưởng).`
      );
    }
  }
  if (missingInsights.length > 0 && safeCards.length >= 3) {
    summaryParts.push(missingInsights[0].message);
  }

  const summaryText = summaryParts.join(" ");

  const digestLines = [
    isEn
      ? `- Elemental Balance: Fire ${counts.Fire}, Water ${counts.Water}, Air ${counts.Air}, Earth ${counts.Earth}${missingElements.length > 0 && safeCards.length >= 3 ? ` (Missing: ${missingElements.join(", ")})` : ""}`
      : `- Cân bằng Nguyên tố: Lửa ${counts.Fire}, Nước ${counts.Water}, Khí ${counts.Air}, Đất ${counts.Earth}${missingElements.length > 0 && safeCards.length >= 3 ? ` (Vắng: ${missingElements.map((e) => ELEMENT_METADATA[e].shortVi).join(", ")})` : ""}`
  ];
  pairs.forEach((p) => {
    digestLines.push(
      `- [${p.leftPosition}: ${p.leftCard.name} (${p.leftElement})] ↔ [${p.rightPosition}: ${p.rightCard.name} (${p.rightElement})]: ${p.badge} — ${p.description}`
    );
  });
  triads.forEach((tr) => {
    digestLines.push(`- Triad (${tr.centerPosition}): ${tr.label} — ${tr.description}`);
  });
  if (missingInsights.length > 0 && safeCards.length >= 3) {
    digestLines.push(`- ${missingInsights[0].message}`);
  }

  return {
    cardElements,
    pairs,
    triads,
    counts,
    percentages,
    dominantElement,
    missingElements,
    missingInsights,
    harmonyScore,
    overallHarmony,
    summaryText,
    promptDigest: digestLines.join("\n")
  };
}

const PIP_RANK_TO_NUMBER = {
  ace: 1,
  "1": 1,
  one: 1,
  two: 2,
  "2": 2,
  three: 3,
  "3": 3,
  four: 4,
  "4": 4,
  five: 5,
  "5": 5,
  six: 6,
  "6": 6,
  seven: 7,
  "7": 7,
  eight: 8,
  "8": 8,
  nine: 9,
  "9": 9,
  ten: 10,
  "10": 10
};

const PIP_ARCHETYPE_MEANINGS = {
  1: {
    rankLabel: "Ace (1)",
    vi: "Mầm mống khởi đầu mới, cơ hội nguyên sơ & tiềm năng thuần khiết",
    en: "Seeds, raw new beginnings, and pure untapped potential"
  },
  2: {
    rankLabel: "2 (Two)",
    vi: "Tính nhị nguyên, đứng trước lựa chọn cân bằng hoặc sự kết nối đôi",
    en: "Duality, weighing a pivotal choice, and partnership balance"
  },
  3: {
    rankLabel: "3 (Three)",
    vi: "Tăng trưởng bước đầu, sự phối hợp nhóm & biểu đạt sáng tạo",
    en: "Initial growth, collaboration, and creative expression"
  },
  4: {
    rankLabel: "4 (Four)",
    vi: "Xây nền tảng vững chắc, khuôn khổ bảo toàn hoặc nguy cơ trì trệ",
    en: "Structure, consolidation, stability, or risk of stagnation"
  },
  5: {
    rankLabel: "5 (Five)",
    vi: "Biến động, va chạm thử thách & lời nhắc linh hoạt thay đổi",
    en: "Disruption, friction/conflict, and necessary adaptation"
  },
  6: {
    rankLabel: "6 (Six)",
    vi: "Hài hòa trở lại, sự hồi phục, chữa lành & trao nhận cân xứng",
    en: "Harmony restored, recovery, healing, and reciprocity"
  },
  7: {
    rankLabel: "7 (Seven)",
    vi: "Đánh giá lại chiến lược, thử thách đức tin & chiều sâu nội tâm",
    en: "Strategic assessment, testing faith, and inner discernment"
  },
  8: {
    rankLabel: "8 (Eight)",
    vi: "Chuyển động tăng tốc, rèn giũa làm chủ kỹ năng & kỷ luật",
    en: "Rapid movement, dedicated mastery, and focused execution"
  },
  9: {
    rankLabel: "9 (Nine)",
    vi: "Độ chín muồi, tự lực viên mãn hoặc ngưỡng thử thách cuối cùng",
    en: "Culmination, personal fruition, and resilience near the finish line"
  },
  10: {
    rankLabel: "10 (Ten)",
    vi: "Hoàn tất một chu kỳ lớn, di sản trọn vẹn hoặc gánh nặng quá tải",
    en: "Cycle completion, full realization, or carrying excess overload"
  }
};

const COURT_RANK_THEMES = {
  Page: {
    vi: "Thông điệp mới, tinh thần học hỏi và sự tò mò khởi phát",
    en: "Fresh messages, curiosity, and a student mindset"
  },
  Knight: {
    vi: "Chuyển động mạnh, hành động theo đuổi mục tiêu và thay đổi nhanh",
    en: "Active pursuit, swift movement, and catalytic change"
  },
  Queen: {
    vi: "Làm chủ nội tâm, sự thấu cảm sâu sắc và sức ảnh hưởng tinh tế",
    en: "Inner mastery, emotional depth, and receptive influence"
  },
  King: {
    vi: "Quyền quyết định, năng lực dẫn dắt và trách nhiệm điều phối",
    en: "Mature authority, strategic leadership, and decisive structure"
  }
};

function detectCourtRank(card) {
  if (!card || typeof card !== "object") return null;
  const rawRank = typeof card.rank === "string" ? card.rank.trim().toLowerCase() : "";
  if (rawRank === "page") return "Page";
  if (rawRank === "knight") return "Knight";
  if (rawRank === "queen") return "Queen";
  if (rawRank === "king") return "King";

  const idStr = typeof card.id === "string" ? card.id.trim().toLowerCase() : "";
  const idMatch = idStr.match(/-(page|knight|queen|king)$/);
  if (idMatch) return capitalize(idMatch[1]);

  const nameStr = typeof card.name === "string" ? card.name.trim() : "";
  const nameMatch = nameStr.match(/^(Page|Knight|Queen|King)\s+of\b/i);
  if (nameMatch) return capitalize(nameMatch[1].toLowerCase());

  return null;
}

function detectIsMajorCard(card) {
  if (!card || typeof card !== "object") return false;
  if (card.arcana === "Major" || (typeof card.arcana === "string" && card.arcana.toLowerCase() === "major")) {
    return true;
  }
  if (typeof card.id === "string" && card.id.trim().toLowerCase().startsWith("major-")) {
    return true;
  }
  if (!card.suit && typeof card.name === "string") {
    return MAJOR_NAME_TO_NUMBER.some(([pattern]) => pattern.test(card.name));
  }
  return false;
}

function resolvePipNumber(card) {
  if (!card || typeof card !== "object") return null;
  if (detectIsMajorCard(card) || detectCourtRank(card)) return null;

  if (typeof card.rank === "string") {
    const mapped = PIP_RANK_TO_NUMBER[card.rank.trim().toLowerCase()];
    if (mapped) return mapped;
  } else if (Number.isInteger(card.rank) && card.rank >= 1 && card.rank <= 10) {
    return card.rank;
  }

  if (Number.isInteger(card.number) && card.number >= 1 && card.number <= 10) {
    return card.number;
  }

  const idStr = typeof card.id === "string" ? card.id.trim().toLowerCase() : "";
  const idParts = idStr.split("-");
  if (idParts.length === 2 && PIP_RANK_TO_NUMBER[idParts[1]]) {
    return PIP_RANK_TO_NUMBER[idParts[1]];
  }

  const nameStr = typeof card.name === "string" ? card.name.trim() : "";
  const nameMatch = nameStr.match(/^(Ace|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|\d{1,2})\s+of\b/i);
  if (nameMatch) {
    return PIP_RANK_TO_NUMBER[nameMatch[1].toLowerCase()] || null;
  }

  return null;
}

/**
 * Compute Numerological Pip Clusters, Number Progression, Court Card Density & Major Arcana Ratio.
 */
export function computeArchetypeClusters(cards, language = "vi") {
  const safeCards = Array.isArray(cards) ? cards.filter(Boolean) : [];
  const isEn = language === "en";
  const total = safeCards.length;

  if (total === 0) {
    return {
      repeatedRanks: [],
      progression: { direction: "none", sequence: [], description: "" },
      courtCards: { count: 0, ratio: 0, isCluster: false, byRank: {}, cards: [], interpretation: "" },
      majorArcana: { count: 0, total: 0, ratio: 0, isMajorHeavy: false, isKarmicTurningPoint: false, interpretation: "" },
      highlights: [],
      promptDigest: ""
    };
  }

  // 1. Repeated Pip Numbers (Ace..10)
  const pipBuckets = new Map();
  const pipSequence = [];

  safeCards.forEach((card, index) => {
    const pip = resolvePipNumber(card);
    if (pip !== null) {
      pipSequence.push({ index, number: pip, card });
      if (!pipBuckets.has(pip)) pipBuckets.set(pip, []);
      pipBuckets.get(pip).push(card);
    }
  });

  const repeatedRanks = [];
  for (const [pipNum, groupCards] of pipBuckets.entries()) {
    if (groupCards.length >= 2) {
      const meta = PIP_ARCHETYPE_MEANINGS[pipNum];
      repeatedRanks.push({
        number: pipNum,
        rankLabel: meta.rankLabel,
        count: groupCards.length,
        cards: groupCards,
        meaning: isEn ? meta.en : meta.vi,
        summary: isEn
          ? `${groupCards.length}x Rank ${meta.rankLabel} (${groupCards.map((c) => c.name).join(", ")}): ${meta.en}.`
          : `Lặp ${groupCards.length} lá số ${meta.rankLabel} (${groupCards.map((c) => c.name).join(", ")}): ${meta.vi}.`
      });
    }
  }
  repeatedRanks.sort((a, b) => b.count - a.count || a.number - b.number);

  // 2. Number Progression across positions (Pip numbers first if >= 3, else Major/all numeric >= 3)
  let seqItems = pipSequence;
  if (seqItems.length < 3) {
    seqItems = safeCards
      .map((card, index) => {
        const pip = resolvePipNumber(card);
        if (pip !== null) return { index, number: pip, card };
        if (detectIsMajorCard(card) && Number.isInteger(card.number)) {
          return { index, number: card.number, card };
        }
        return null;
      })
      .filter(Boolean);
  }

  let progression = { direction: "none", sequence: seqItems.map((s) => s.number), description: "" };
  if (seqItems.length >= 3) {
    const nums = seqItems.map((s) => s.number);
    let nonDecreasing = true;
    let nonIncreasing = true;
    let strictUpSteps = 0;
    let strictDownSteps = 0;

    for (let i = 0; i < nums.length - 1; i += 1) {
      if (nums[i + 1] > nums[i]) {
        nonIncreasing = false;
        strictUpSteps += 1;
      } else if (nums[i + 1] < nums[i]) {
        nonDecreasing = false;
        strictDownSteps += 1;
      }
    }

    if (nonDecreasing && strictUpSteps >= 2) {
      progression = {
        direction: "ascending",
        sequence: nums,
        description: isEn
          ? `Ascending number progression (${nums.join(" → ")}): evolving momentum—energy is building step-by-step toward expansion.`
          : `Chuỗi số tăng tiến (${nums.join(" → ")}): đà năng lượng đang phát triển mở rộng từng bước từ khởi điểm lên cao trào.`
      };
    } else if (nonIncreasing && strictDownSteps >= 2) {
      progression = {
        direction: "descending",
        sequence: nums,
        description: isEn
          ? `Descending number progression (${nums.join(" → ")}): winding down complexity to release pressure and return to core basics.`
          : `Chuỗi số giảm dần (${nums.join(" → ")}): xu hướng thu gọn áp lực, khép lại sự phức tạp để quay về giá trị cốt lõi ban đầu.`
      };
    }
  }

  // 3. Court Card Density
  const foundCourts = [];
  const courtByRank = { Page: 0, Knight: 0, Queen: 0, King: 0 };
  safeCards.forEach((card) => {
    const cRank = detectCourtRank(card);
    if (cRank) {
      foundCourts.push({ card, courtRank: cRank });
      courtByRank[cRank] = (courtByRank[cRank] || 0) + 1;
    }
  });

  const isCourtCluster = foundCourts.length >= 2;
  let courtInterpretation = "";
  if (isCourtCluster) {
    const dominantCourtRank = Object.entries(courtByRank)
      .filter(([, cnt]) => cnt > 0)
      .sort((a, b) => b[1] - a[1])[0]?.[0];
    const rankHint = dominantCourtRank
      ? (isEn ? COURT_RANK_THEMES[dominantCourtRank].en : COURT_RANK_THEMES[dominantCourtRank].vi)
      : "";
    courtInterpretation = isEn
      ? `High Court Card density (${foundCourts.length} cards: ${foundCourts.map((f) => f.card.name).join(", ")}): external people/stakeholders or distinct inner persona facets are actively shaping this situation. ${rankHint}.`
      : `Mật độ lá Hoàng gia cao (${foundCourts.length} lá: ${foundCourts.map((f) => f.card.name).join(", ")}): có sự can dự rõ nét của những nhân vật xung quanh hoặc các mặt tính cách nội tâm đang trực tiếp chi phối cục diện (${rankHint.toLowerCase()}).`;
  }

  // 4. Major Arcana Ratio
  const majorCards = safeCards.filter(detectIsMajorCard);
  const majorCount = majorCards.length;
  const majorRatio = majorCount / total;
  const isKarmicTurningPoint = total >= 3 && majorRatio >= 0.5;
  let majorInterpretation = "";
  if (isKarmicTurningPoint) {
    majorInterpretation = isEn
      ? `High Major Arcana ratio (${majorCount}/${total} — ${Math.round(majorRatio * 100)}%): marks a structural or karmic life-chapter turning point rather than a minor day-to-day fluctuation.`
      : `Tỷ lệ Ẩn Chính áp đảo (${majorCount}/${total} lá — ${Math.round(majorRatio * 100)}%): báo hiệu một bước ngoặt mang tính cấu trúc lớn hoặc bài học chuyển giao chương đời quan trọng, không chỉ là biến động vụn vặt thường ngày.`;
  } else if (total >= 3 && majorCount === 0) {
    majorInterpretation = isEn
      ? `100% Minor Arcana (${total} cards): outcomes rest largely in your practical day-to-day choices and immediate habits.`
      : `100% Ẩn Phụ (${total} lá): cục diện nằm trọn trong tầm kiểm soát và thói quen ứng xử thực tế hàng ngày của bạn.`;
  }

  const highlights = [];
  if (majorInterpretation) highlights.push(majorInterpretation);
  repeatedRanks.forEach((r) => highlights.push(r.summary));
  if (progression.direction !== "none") highlights.push(progression.description);
  if (courtInterpretation) highlights.push(courtInterpretation);

  return {
    repeatedRanks,
    progression,
    courtCards: {
      count: foundCourts.length,
      ratio: foundCourts.length / total,
      isCluster: isCourtCluster,
      byRank: courtByRank,
      cards: foundCourts.map((f) => f.card),
      interpretation: courtInterpretation
    },
    majorArcana: {
      count: majorCount,
      total,
      ratio: majorRatio,
      isMajorHeavy: isKarmicTurningPoint,
      isKarmicTurningPoint,
      interpretation: majorInterpretation
    },
    highlights,
    promptDigest: highlights.map((h) => `- ${h}`).join("\n")
  };
}

/**
 * Generate a multi-dimensional, deep reading summary analysis object
 */
export function composeSpreadSummary(
  drawnCards,
  spreadPresetId,
  perspective = "general",
  language = "vi",
  question = "",
  seed,
  customPositions = null
) {
  if (!Array.isArray(drawnCards) || drawnCards.length === 0) return null;
  
  const normalizedSpreadId = normalizeSpreadId(spreadPresetId);
  const activePerspective = PERSPECTIVES.some(p => p.key === perspective) ? perspective : "general";
  const positions = getPositionRoles(normalizedSpreadId, activePerspective, language);
  
  const metrics = computePatternMetrics(drawnCards);
  const tension = pickMainTension(drawnCards, metrics, activePerspective, language);
  
  const summarySeed = Number.isFinite(seed)
    ? seed
    : deriveSummarySeed(drawnCards, normalizedSpreadId, activePerspective, language, question, customPositions);
  const rng = createSeededRandom(summarySeed + 2);
  const introBankPerspective = INTRO_BANK[activePerspective] || INTRO_BANK.general;
  const introText = pickTemplate(introBankPerspective[language] || introBankPerspective.vi, rng);
  
  const adviceBankPerspective = ADVICE_BANK[activePerspective] || ADVICE_BANK.general;
  const adviceText = pickTemplate(adviceBankPerspective[language] || adviceBankPerspective.vi, rng);
  
  const interpretedCards = drawnCards.map((card, index) => {
    const isEn = language === 'en';
    const fallbackList = [];
    for (let i = 0; i < 20; i++) {
      fallbackList.push(isEn ? `Position ${i + 1}` : `Vị trí ${i + 1}`);
    }
    const customLabel = Array.isArray(customPositions) && typeof customPositions[index] === "string"
      ? customPositions[index].trim()
      : "";
    const position = customLabel || (Array.isArray(positions) ? positions[index] : positions) || fallbackList[index];
    
    // get basic meaning
    const orientation = card?.orientation || "upright";
    const humanMeaning = getMeaningField(card, activePerspective, orientation);
    
    // get situation impact
    const impact = getImpactSentence(activePerspective, orientation, language);
    
    return {
      card,
      position,
      humanMeaning,
      impact
    };
  });

  const resolvedPosLabels = interpretedCards.map((item) => item.position);
  const dignities = computeElementalDignities(drawnCards, resolvedPosLabels, {
    language,
    perspective: activePerspective
  });
  const clusters = computeArchetypeClusters(drawnCards, language);
  
  return {
    context: activePerspective,
    intro: `${introText} ${tension}`,
    positions: interpretedCards,
    coreMessage: language === "en"
      ? `The overall story of these cards is: ${tension}`
      : `Câu chuyện chung của các lá bài này là: ${tension}`,
    advice: adviceText,
    dignities,
    clusters
  };
}

export const CONTEXTS = PERSPECTIVES;

export function analyzeSpreadPatterns(cards, language = "vi") {
  const safeCards = Array.isArray(cards) ? cards : [];
  const metrics = computePatternMetrics(safeCards);
  const tone = [];
  if (metrics.dominantSuit && metrics.dominantSuitRatio >= 0.4) {
    if (language === 'en') {
      if (metrics.dominantSuit === "Cups") tone.push("Emotional (Cups)");
      else if (metrics.dominantSuit === "Wands") tone.push("Action-oriented (Wands)");
      else if (metrics.dominantSuit === "Swords") tone.push("Intellectual/Challenging (Swords)");
      else if (metrics.dominantSuit === "Pentacles") tone.push("Practical/Material (Pentacles)");
    } else {
      if (metrics.dominantSuit === "Cups") tone.push("Cảm xúc (Emotional)");
      else if (metrics.dominantSuit === "Wands") tone.push("Động lực/Hành động (Action-oriented)");
      else if (metrics.dominantSuit === "Swords") tone.push("Áp lực trí óc/Thách thức (Intellectual/Challenging)");
      else if (metrics.dominantSuit === "Pentacles") tone.push("Thực tế/Vật chất (Practical/Material)");
    }
  }
  return {
    tone,
    majorCount: safeCards.filter(c => c?.arcana === "Major").length,
    reversedCount: safeCards.filter(c => c?.orientation === "reversed").length
  };
}

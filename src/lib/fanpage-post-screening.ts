import { normalizeVietnamese, parseAssistedImport } from "@/lib/import-parser";
import type { AssistedImportSuggestion } from "@/lib/types";

export type FanpagePostRelevanceLabel = "likely_activity" | "needs_review" | "unlikely_activity";
export type FanpagePostScreeningRecommendation = "review" | "needs_more_info" | "skip";

export type FanpagePostRelevance = {
  score: number;
  label: FanpagePostRelevanceLabel;
  recommendation: FanpagePostScreeningRecommendation;
  confidence: "low" | "medium" | "high";
  reasons: string[];
  warnings: string[];
};

export type FanpagePostCandidate = {
  id: string;
  rawText: string;
  sourceUrl?: string;
  suggestion: AssistedImportSuggestion;
  relevance: FanpagePostRelevance;
  warnings: string[];
};

type ClassificationInput = {
  rawText: string;
  sourceUrl?: string;
  suggestion?: AssistedImportSuggestion;
};

type BatchScreeningInput = {
  batchText: string;
  defaultSourceUrl?: string;
};

const POSITIVE_SIGNALS: { keywords: string[]; score: number; reason: string }[] = [
  { keywords: ["dang ky", "link dang ky", "form dang ky"], score: 14, reason: "Có tín hiệu đăng ký." },
  { keywords: ["han dang ky", "deadline", "dang ky truoc"], score: 12, reason: "Có hạn đăng ký." },
  { keywords: ["hoi thao", "workshop", "tap huan"], score: 12, reason: "Có dạng chương trình/hội thảo." },
  { keywords: ["cuoc thi", "minigame", "mini game"], score: 10, reason: "Có dạng cuộc thi/sự kiện." },
  { keywords: ["tinh nguyen", "chu nhat xanh", "hien mau"], score: 12, reason: "Có tín hiệu hoạt động tình nguyện." },
  { keywords: ["tham gia", "sinh vien", "clb", "doan hoi"], score: 6, reason: "Có ngữ cảnh sinh viên tham gia." },
];

const NEGATIVE_SIGNALS: { keywords: string[]; penalty: number; warning: string }[] = [
  { keywords: ["chuc mung", "vinh danh"], penalty: 18, warning: "Có vẻ là bài chúc mừng/vinh danh hơn là hoạt động mới." },
  { keywords: ["album", "hinh anh", "anh hoat dong"], penalty: 18, warning: "Có vẻ là album/tổng kết sau hoạt động." },
  { keywords: ["ket qua", "danh sach trung tuyen"], penalty: 14, warning: "Có vẻ là bài kết quả/thông báo sau sự kiện." },
  { keywords: ["lich nghi", "nghi le"], penalty: 20, warning: "Có vẻ là thông báo lịch nghỉ, không phải hoạt động đăng ký." },
  { keywords: ["tuyen dung", "viec lam"], penalty: 12, warning: "Có tín hiệu tuyển dụng; cần kiểm tra trước khi đưa vào hoạt động sinh viên." },
];

export function classifyFanpagePostRelevance(input: ClassificationInput): FanpagePostRelevance {
  const rawText = input.rawText.trim();
  const suggestion = input.suggestion ?? parseAssistedImport({ rawText, sourceUrl: input.sourceUrl });
  const normalizedText = normalizeVietnamese(rawText);
  const reasons: string[] = [];
  const warnings: string[] = [];
  let score = 0;

  if (suggestion.startTime) {
    score += 22;
    reasons.push("Có thời gian diễn ra.");
  }

  if (suggestion.location) {
    score += 16;
    reasons.push("Có địa điểm hoặc hình thức rõ.");
  }

  if (suggestion.registrationUrl) {
    score += 18;
    reasons.push("Có link đăng ký.");
  }

  if (suggestion.sourceUrl || input.sourceUrl) {
    score += 4;
    reasons.push("Có source URL để admin đối chiếu.");
  }

  for (const signal of POSITIVE_SIGNALS) {
    if (signal.keywords.some((keyword) => normalizedText.includes(keyword))) {
      score += signal.score;
      reasons.push(signal.reason);
    }
  }

  for (const signal of NEGATIVE_SIGNALS) {
    if (signal.keywords.some((keyword) => normalizedText.includes(keyword))) {
      score -= signal.penalty;
      warnings.push(signal.warning);
    }
  }

  if (!suggestion.startTime) warnings.push("Thiếu thời gian diễn ra rõ ràng.");
  if (!suggestion.location) warnings.push("Thiếu địa điểm hoặc hình thức rõ ràng.");
  if (!suggestion.registrationUrl && !normalizedText.includes("dang ky")) {
    warnings.push("Thiếu tín hiệu đăng ký hoặc lời mời tham gia.");
  }

  const boundedScore = Math.max(0, Math.min(100, score));

  if (boundedScore >= 70) {
    return {
      score: boundedScore,
      label: "likely_activity",
      recommendation: "review",
      confidence: warnings.length <= 1 ? "high" : "medium",
      reasons: uniqueStrings(reasons),
      warnings: uniqueStrings(warnings),
    };
  }

  if (boundedScore >= 40) {
    return {
      score: boundedScore,
      label: "needs_review",
      recommendation: "needs_more_info",
      confidence: "medium",
      reasons: uniqueStrings(reasons),
      warnings: uniqueStrings(warnings),
    };
  }

  return {
    score: boundedScore,
    label: "unlikely_activity",
    recommendation: "skip",
    confidence: "low",
    reasons: uniqueStrings(reasons),
    warnings: uniqueStrings(warnings.length > 0 ? warnings : ["Thiếu tín hiệu hoạt động rõ ràng."]),
  };
}

export function screenFanpagePostBatch(input: BatchScreeningInput): FanpagePostCandidate[] {
  const blocks = splitBatchBlocks(input.batchText);

  return blocks.map((block, index) => {
    const sourceUrl = extractSourceUrl(block) ?? cleanOptional(input.defaultSourceUrl);
    const rawText = stripSourceLines(block).trim() || block.trim();
    const suggestion = parseAssistedImport({ rawText, sourceUrl });
    const relevance = classifyFanpagePostRelevance({ rawText, sourceUrl, suggestion });

    return {
      id: `candidate-${index + 1}`,
      rawText,
      sourceUrl,
      suggestion,
      relevance,
      warnings: uniqueStrings([...relevance.warnings, ...suggestion.warnings]),
    };
  });
}

function splitBatchBlocks(value: string) {
  return value
    .split(/^\s*(?:-{3,}|={3,})\s*$/m)
    .map((block) => block.trim())
    .filter(Boolean);
}

function extractSourceUrl(value: string) {
  const sourceLine = value
    .split(/\r?\n/)
    .find((line) => /^(source|ngu[oồ]n)\s*:/iu.test(line.trim()));

  return sourceLine?.match(/https?:\/\/[^\s<>"')]+/i)?.[0]?.replace(/[.,;]+$/g, "");
}

function stripSourceLines(value: string) {
  return value
    .split(/\r?\n/)
    .filter((line) => !/^(source|ngu[oồ]n)\s*:/iu.test(line.trim()))
    .join("\n");
}

function cleanOptional(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

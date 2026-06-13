import type { ActivityMode, AssistedImportSuggestion } from "@/lib/types";

export type AssistedImportInput = {
  rawText: string;
  sourceUrl?: string;
};

type ParsedDate = {
  day: number;
  month: number;
  year: number;
  index: number;
};

type ParsedTime = {
  hour: number;
  minute: number;
  index: number;
};

const URL_PATTERN = /https?:\/\/[^\s<>"')]+/gi;
const DATE_PATTERN = /(?:ng[aà]y\s*)?(\d{1,2})[/-](\d{1,2})[/-](\d{4})/gi;
const TIME_PATTERN = /(\d{1,2})(?::|h)(\d{2})?/gi;
const VOLUNTEER_KEYWORDS = ["tinh nguyen", "chu nhat xanh", "hien mau", "mua he xanh", "tie[p]? suc"];
const TRAINING_POINT_KEYWORDS = ["diem ren luyen", "drl", "diem cong", "tap huan", "minh chung"];
const ONLINE_KEYWORDS = ["online", "truc tuyen", "google meet", "zoom", "meet.google", "teams.microsoft"];
const LOCATION_KEYWORDS = ["dia diem", "hoi truong", "phong", "san", "tai "];
const DEADLINE_KEYWORDS = ["han dang ky", "deadline", "dang ky truoc", "den het ngay"];

export function parseAssistedImport(input: AssistedImportInput): AssistedImportSuggestion {
  const rawText = input.rawText.trim();
  const sourceUrl = cleanOptional(input.sourceUrl);
  const lines = splitMeaningfulLines(rawText);
  const normalizedText = normalizeVietnamese(rawText);
  const title = extractTitle(lines);
  const description = extractDescriptionCandidate(lines, title);
  const dateTimes = extractDateTimes(rawText);
  const deadline = extractDeadline(rawText);
  const location = extractLocation(lines);
  const registrationUrl = extractRegistrationUrl(rawText);
  const mode = detectMode(normalizedText, location);
  const reviewNotes = extractReviewNotes(normalizedText);
  const warnings: string[] = [];

  if (!title) warnings.push("Parser chưa tìm thấy tiêu đề rõ ràng.");
  if (!description) warnings.push("Parser chưa tạo được mô tả an toàn; admin cần viết mô tả trước khi lưu.");
  if (!dateTimes.startTime) warnings.push("Parser chưa tìm thấy ngày/giờ bắt đầu rõ ràng.");
  if (!location) warnings.push("Parser chưa tìm thấy địa điểm rõ ràng.");
  if (dateTimes.dateFound && !dateTimes.timeFound) {
    warnings.push("Parser tìm thấy ngày nhưng chưa thấy giờ cụ thể.");
  }

  if (sourceUrl && !isHttpUrl(sourceUrl)) {
    warnings.push("Source URL cần được kiểm tra vì không phải liên kết http/https hợp lệ.");
  }

  const categoryId = detectCategoryId(normalizedText);
  const tagIds = detectTagIds(normalizedText, registrationUrl);

  if (categoryId === "cat-community") {
    reviewNotes.push("Phân loại mặc định là cộng đồng, admin cần kiểm tra lại trước khi lưu.");
  }

  return {
    title,
    summary: description ? summarize(description) : undefined,
    description,
    organizationHint: extractOrganizationHint(lines),
    facultyHint: extractFacultyHint(lines),
    categoryId,
    tagIds,
    startTime: dateTimes.startTime,
    endTime: dateTimes.endTime,
    registrationDeadline: deadline,
    location,
    mode,
    registrationUrl,
    sourceUrl,
    reviewNotes,
    warnings,
    confidence: getConfidence(warnings),
  };
}

export function normalizeVietnamese(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function splitMeaningfulLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function extractTitle(lines: string[]) {
  const titleLine = lines.find((line) => {
    const normalized = normalizeVietnamese(line);
    return (
      !isHttpUrl(line) &&
      normalized.length >= 8 &&
      !normalized.startsWith("thoi gian") &&
      !normalized.startsWith("dia diem") &&
      !normalized.startsWith("han dang ky") &&
      !normalized.startsWith("deadline") &&
      !normalized.startsWith("link dang ky")
    );
  });

  return titleLine?.replace(/^[\s📣🔔\-–*]+/u, "").trim();
}

function extractDescriptionCandidate(lines: string[], title?: string) {
  const descriptionLines = lines.filter((line) => {
    if (line === title) return false;

    const normalized = normalizeVietnamese(line);
    const hasMetadataPrefix =
      normalized.startsWith("thoi gian") ||
      normalized.startsWith("dia diem") ||
      normalized.startsWith("han dang ky") ||
      normalized.startsWith("deadline") ||
      normalized.startsWith("link dang ky") ||
      normalized.startsWith("form dang ky") ||
      normalized.startsWith("dang ky tai") ||
      normalized.startsWith("xem thong tin");
    const hasUrl = /https?:\/\//i.test(line);
    const hasTrainingPoint = TRAINING_POINT_KEYWORDS.some((keyword) => normalized.includes(keyword));

    return !hasMetadataPrefix && !hasUrl && !hasTrainingPoint;
  });

  const description = descriptionLines.join("\n").trim();
  return description || undefined;
}

function summarize(value: string) {
  const compact = value.replace(/\s+/g, " ").trim();
  if (!compact) return undefined;
  return compact.length > 180 ? `${compact.slice(0, 177).trim()}...` : compact;
}

function extractDateTimes(value: string) {
  const dates = findDates(value);
  const firstDate = dates[0];
  const timeRange = findTimeRange(value);
  const firstTime = timeRange?.start ?? findTimes(value)[0];
  const result: {
    startTime?: string;
    endTime?: string;
    dateFound: boolean;
    timeFound: boolean;
  } = {
    dateFound: dates.length > 0,
    timeFound: Boolean(firstTime),
  };

  if (!firstDate || !firstTime) {
    return result;
  }

  result.startTime = toDateTimeLocal(firstDate, firstTime);

  if (timeRange?.end) {
    result.endTime = toDateTimeLocal(firstDate, timeRange.end);
  }

  return result;
}

function extractDeadline(value: string) {
  const lines = splitMeaningfulLines(value);
  const deadlineLine = lines.find((line) =>
    DEADLINE_KEYWORDS.some((keyword) => normalizeVietnamese(line).includes(keyword)),
  );

  if (!deadlineLine) return undefined;

  const date = findDates(deadlineLine)[0];
  if (!date) return undefined;

  const time = findTimes(deadlineLine)[0] ?? { hour: 23, minute: 59, index: 0 };
  return toDateTimeLocal(date, time);
}

function findDates(value: string): ParsedDate[] {
  const dates: ParsedDate[] = [];
  for (const match of value.matchAll(DATE_PATTERN)) {
    dates.push({
      day: Number(match[1]),
      month: Number(match[2]),
      year: Number(match[3]),
      index: match.index ?? 0,
    });
  }
  return dates.filter((date) => isValidDateParts(date));
}

function findTimes(value: string): ParsedTime[] {
  const times: ParsedTime[] = [];
  for (const match of value.matchAll(TIME_PATTERN)) {
    const hour = Number(match[1]);
    const minute = match[2] ? Number(match[2]) : 0;
    if (hour <= 23 && minute <= 59) {
      times.push({ hour, minute, index: match.index ?? 0 });
    }
  }
  return times;
}

function findTimeRange(value: string) {
  const match = value.match(/(\d{1,2})(?::|h)(\d{2})?\s*(?:-|đến|den|–)\s*(\d{1,2})(?::|h)(\d{2})?/i);
  if (!match) return undefined;

  const start = { hour: Number(match[1]), minute: match[2] ? Number(match[2]) : 0, index: match.index ?? 0 };
  const end = { hour: Number(match[3]), minute: match[4] ? Number(match[4]) : 0, index: match.index ?? 0 };

  if (start.hour > 23 || start.minute > 59 || end.hour > 23 || end.minute > 59) return undefined;
  return { start, end };
}

function extractLocation(lines: string[]) {
  for (const line of lines) {
    const normalized = normalizeVietnamese(line);

    if (normalized.includes("dia diem")) {
      return cleanLocation(line.replace(/.*?[:：]\s*/u, ""));
    }

    if (LOCATION_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
      const atMatch = line.match(/\b(?:tại|tai)\s+(.+)$/iu);
      return cleanLocation(atMatch?.[1] ?? line);
    }
  }

  return undefined;
}

function cleanLocation(value: string) {
  const cleaned = value.replace(URL_PATTERN, "").replace(/\s+/g, " ").trim();
  return cleaned || undefined;
}

function extractRegistrationUrl(value: string) {
  const urls = [...value.matchAll(URL_PATTERN)].map((match) => match[0].replace(/[.,;]+$/g, ""));
  if (urls.length === 0) return undefined;

  const lines = splitMeaningfulLines(value);
  const registrationLine = lines.find((line) => {
    URL_PATTERN.lastIndex = 0;
    return normalizeVietnamese(line).includes("dang ky") && URL_PATTERN.test(line);
  });
  URL_PATTERN.lastIndex = 0;

  if (registrationLine) {
    URL_PATTERN.lastIndex = 0;
    return registrationLine.match(URL_PATTERN)?.[0]?.replace(/[.,;]+$/g, "");
  }

  return (
    urls.find((url) => /forms\.gle|docs\.google\.com\/forms/i.test(url)) ??
    urls[0]
  );
}

function detectMode(normalizedText: string, location?: string): ActivityMode {
  const hasOnline = ONLINE_KEYWORDS.some((keyword) => normalizedText.includes(keyword));
  const normalizedLocation = normalizeVietnamese(location ?? "");
  const hasPhysicalLocation =
    Boolean(location) &&
    (LOCATION_KEYWORDS.some((keyword) => normalizedLocation.includes(keyword.trim())) ||
      !ONLINE_KEYWORDS.some((keyword) => normalizedLocation.includes(keyword)));

  if (hasOnline && hasPhysicalLocation) return "hybrid";
  if (hasOnline) return "online";
  return "offline";
}

function detectCategoryId(normalizedText: string) {
  return VOLUNTEER_KEYWORDS.some((keyword) => new RegExp(keyword).test(normalizedText))
    ? "cat-volunteer"
    : "cat-community";
}

function detectTagIds(normalizedText: string, registrationUrl?: string) {
  const tagIds = new Set<string>();
  if (registrationUrl || normalizedText.includes("dang ky")) tagIds.add("tag-registration");
  if (normalizedText.includes("workshop") || normalizedText.includes("tap huan")) tagIds.add("tag-workshop");
  if (normalizedText.includes("cong dong") || normalizedText.includes("giao luu")) tagIds.add("tag-community");
  return [...tagIds];
}

function extractReviewNotes(normalizedText: string) {
  const notes: string[] = [];
  if (TRAINING_POINT_KEYWORDS.some((keyword) => normalizedText.includes(keyword))) {
    notes.push("Nội dung nhắc đến điểm/minh chứng. Hãy đảm bảo quy định về minh chứng được ghi rõ trong phần mô tả.");
  }
  return notes;
}

function extractOrganizationHint(lines: string[]) {
  const line = lines.find((item) => /đơn vị|don vi|ban tổ chức|ban to chuc/i.test(normalizeVietnamese(item)));
  return line?.replace(/.*?[:：]\s*/u, "").trim();
}

function extractFacultyHint(lines: string[]) {
  const line = lines.find((item) => /khoa|viện|vien/i.test(normalizeVietnamese(item)));
  return line?.trim();
}

function getConfidence(warnings: string[]) {
  if (warnings.length === 0) return "high";
  if (warnings.length <= 2) return "medium";
  return "low";
}

function toDateTimeLocal(date: ParsedDate, time: ParsedTime) {
  return `${date.year.toString().padStart(4, "0")}-${date.month.toString().padStart(2, "0")}-${date.day
    .toString()
    .padStart(2, "0")}T${time.hour.toString().padStart(2, "0")}:${time.minute.toString().padStart(2, "0")}`;
}

function isValidDateParts(date: ParsedDate) {
  if (date.month < 1 || date.month > 12 || date.day < 1 || date.day > 31) return false;
  const parsed = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return (
    parsed.getUTCFullYear() === date.year &&
    parsed.getUTCMonth() === date.month - 1 &&
    parsed.getUTCDate() === date.day
  );
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function cleanOptional(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

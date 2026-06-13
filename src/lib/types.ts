export type ActivityStatus = "draft" | "pending" | "published" | "expired";
export type ActivityMode = "online" | "offline" | "hybrid";
export type SourceImportStatus = "draft" | "parsed" | "reviewed" | "converted" | "rejected";
export type SourceType = "manual" | "facebook" | "website" | "google_form" | "other";
export type RegistrationStatus = "registered" | "cancelled" | "attended";
export type EvidenceReviewStatus = "pending" | "accepted" | "rejected";
export type OrganizationType = "faculty" | "institute" | "club" | "youth_union" | "association" | "other";

export type EvidenceMimeType = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export type Registration = {
  id: string;
  userId: string;
  activityId: string;
  status: RegistrationStatus;
  registeredAt: string;
  cancelledAt?: string;
  attendedAt?: string;
};

export type ParticipationEvidence = {
  id: string;
  userId: string;
  activityId: string;
  storagePath: string;
  fileName: string;
  mimeType: EvidenceMimeType;
  sizeBytes: number;
  createdAt: string;
  reviewStatus: EvidenceReviewStatus;
  reviewedAt?: string;
};

export type ReviewerEvidence = ParticipationEvidence & {
  activityTitle: string;
  activitySlug: string;
  organizationName: string;
  studentEmail: string;
  studentDisplayName?: string;
  reviewNoteInternal?: string;
};

export type Faculty = {
  id: string;
  slug: string;
  name: string;
  isActive?: boolean;
};

export type Organization = {
  id: string;
  slug: string;
  name: string;
  type: OrganizationType;
  facultyId?: string;
  fanpageUrl?: string;
  avatarUrl?: string;
  isActive?: boolean;
};

export type OfficialFanpage = {
  id: string;
  slug: string;
  name: string;
  type: OrganizationType;
  organizationId?: string;
  fanpageUrl: string;
  avatarUrl?: string;
  isActive?: boolean;
};

export type ActivityCategory = {
  id: string;
  slug: string;
  name: string;
  isActive?: boolean;
};

export type ActivityTag = {
  id: string;
  slug: string;
  name: string;
};

export type Activity = {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  description: string;
  organizationId: string;
  categoryId: string;
  facultyId?: string;
  tagIds: string[];
  startTime: string;
  endTime?: string;
  registrationDeadline?: string;
  location?: string;
  mode: ActivityMode;
  registrationUrl?: string;
  sourceUrl?: string;
  sourceType?: SourceType;
  sourcePublishedAt?: string;
  posterUrl?: string;
  status: ActivityStatus;
  createdAt?: string;
};

export type ActivityFilters = {
  query: string;
  organizationId: string;
  categoryId: string;
  deadlineStatus: "all" | "open" | "closingSoon" | "closed";
  participationStatus: "all" | "registered";
};

export type AssistedImportSuggestion = {
  title?: string;
  summary?: string;
  description?: string;
  organizationId?: string;
  organizationHint?: string;
  facultyId?: string;
  facultyHint?: string;
  categoryId: string;
  tagIds: string[];
  startTime?: string;
  endTime?: string;
  registrationDeadline?: string;
  location?: string;
  mode: ActivityMode;
  registrationUrl?: string;
  sourceUrl?: string;
  reviewNotes: string[];
  warnings: string[];
  confidence: "low" | "medium" | "high";
};

export type SourceImport = {
  id: string;
  activityId?: string;
  sourceUrl?: string;
  sourceType: SourceType;
  rawText: string;
  parsedData: AssistedImportSuggestion;
  status: SourceImportStatus;
  reviewNotes?: string;
  createdAt: string;
  reviewedAt?: string;
};

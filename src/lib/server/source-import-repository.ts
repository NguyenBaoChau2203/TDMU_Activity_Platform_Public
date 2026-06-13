import type { SupabaseClient } from "@supabase/supabase-js";
import type { AssistedImportSuggestion, SourceImportStatus, SourceType } from "@/lib/types";

export type SourceImportRepositoryInput = {
  activityId: string;
  sourceUrl?: string;
  sourceType: SourceType;
  rawText: string;
  parsedData: AssistedImportSuggestion;
  status: SourceImportStatus;
  reviewNotes?: string;
  reviewedAt?: string;
};

export class SourceImportRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "SourceImportRepositoryError";
  }
}

export async function createSourceImportRecord(
  client: SupabaseClient,
  input: SourceImportRepositoryInput,
) {
  const { data, error } = await client
    .from("source_imports")
    .insert({
      activity_id: input.activityId,
      source_url: nullableString(input.sourceUrl),
      source_type: input.sourceType,
      raw_text: input.rawText,
      parsed_data: input.parsedData,
      status: input.status,
      review_notes: nullableString(input.reviewNotes),
      reviewed_at: input.reviewedAt ?? null,
    })
    .select("id")
    .single();

  if (error) {
    throw new SourceImportRepositoryError("Khong the luu nhat ky import production.", error.message);
  }

  return data as { id: string };
}

function nullableString(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

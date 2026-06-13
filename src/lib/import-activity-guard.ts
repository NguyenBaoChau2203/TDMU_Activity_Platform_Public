import {
  validateActivityInput,
  type ActivityFormInput,
} from "@/lib/activity-validation";
import type { ActivityStatus } from "@/lib/types";

export type ImportedActivitySaveStatus = Extract<ActivityStatus, "draft" | "pending">;

export const IMPORT_ACTIVITY_SAVE_STATUS_ERROR =
  "Import chỉ được lưu thành bản nháp hoặc chờ duyệt; hãy publish thủ công từ dashboard sau khi review.";

export function isImportedActivitySaveStatus(status: ActivityStatus): status is ImportedActivitySaveStatus {
  return status === "draft" || status === "pending";
}

export function validateImportedActivitySaveInput(input: ActivityFormInput) {
  const errors = validateActivityInput(input);

  if (!isImportedActivitySaveStatus(input.status)) {
    errors.push(IMPORT_ACTIVITY_SAVE_STATUS_ERROR);
  }

  return errors;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const INVALID_PRODUCTION_ACTIVITY_ID_MESSAGE =
  "ID hoạt động không hợp lệ. Vui lòng chọn hoạt động chính thức trên hệ thống.";

export const DEMO_ACTIVITY_SAVE_MESSAGE =
  "Không thể lưu hoạt động dùng thử (demo) vào hệ thống thực. Vui lòng chọn hoạt động chính thức từ Supabase.";

export function isProductionActivityId(activityId: string) {
  return UUID_REGEX.test(activityId);
}

export function getProductionActivityIdErrorMessage(activityId: string) {
  if (isProductionActivityId(activityId)) {
    return null;
  }

  return activityId.startsWith("local-")
    ? DEMO_ACTIVITY_SAVE_MESSAGE
    : INVALID_PRODUCTION_ACTIVITY_ID_MESSAGE;
}

"use server";

import { revalidatePath } from "next/cache";
import {
  getCurrentAuthUserResult,
  isMissingStudentProfileFallback,
  MISSING_STUDENT_PROFILE_MESSAGE,
} from "@/lib/server/current-auth-user";
import {
  cancelRegistration,
  getRegistrationForUser,
  listRegistrationsForUser,
  markAttended,
  RegistrationRepositoryError,
  registerForActivity,
} from "@/lib/server/registration-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { Registration } from "@/lib/types";

export type RegistrationActionResult =
  | {
      ok: true;
      registration: Registration | null;
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export type ListRegistrationsActionResult =
  | {
      ok: true;
      registrations: Registration[];
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export async function getMyRegistrationForActivityAction(
  activityId: string,
): Promise<RegistrationActionResult> {
  const guarded = await getGuardedRegistrationClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const registration = await getRegistrationForUser(guarded.client, guarded.userId, activityId);

    return {
      ok: true,
      registration,
      message: "Đã tải trạng thái đăng ký.",
    };
  } catch (error) {
    return registrationActionError(error, "Không thể tải trạng thái đăng ký.");
  }
}

export async function listMyRegistrationsAction(): Promise<ListRegistrationsActionResult> {
  const guarded = await getGuardedRegistrationClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const registrations = await listRegistrationsForUser(guarded.client, guarded.userId);

    return {
      ok: true,
      registrations,
      message: "Đã tải danh sách đăng ký.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof RegistrationRepositoryError
          ? error.message
          : "Không thể tải danh sách đăng ký.",
    };
  }
}

export async function registerForActivityAction(
  activityId: string,
): Promise<RegistrationActionResult> {
  const guarded = await getGuardedRegistrationClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const registration = await registerForActivity(guarded.client, guarded.userId, activityId);
    revalidateRegistrationPaths();

    return {
      ok: true,
      registration,
      message: "Đã đăng ký hoạt động.",
    };
  } catch (error) {
    return registrationActionError(error, "Không thể đăng ký hoạt động.");
  }
}

export async function cancelRegistrationAction(
  activityId: string,
): Promise<RegistrationActionResult> {
  const guarded = await getGuardedRegistrationClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const registration = await cancelRegistration(guarded.client, guarded.userId, activityId);
    revalidateRegistrationPaths();

    return {
      ok: true,
      registration,
      message: "Đã hủy đăng ký.",
    };
  } catch (error) {
    return registrationActionError(error, "Không thể hủy đăng ký.");
  }
}

export async function markAttendedAction(
  activityId: string,
): Promise<RegistrationActionResult> {
  const guarded = await getGuardedRegistrationClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const registration = await markAttended(guarded.client, guarded.userId, activityId);
    revalidateRegistrationPaths();

    return {
      ok: true,
      registration,
      message: "Đã đánh dấu đã tham gia (ghi chú cá nhân).",
    };
  } catch (error) {
    return registrationActionError(error, "Không thể đánh dấu đã tham gia.");
  }
}

async function getGuardedRegistrationClient() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      ok: false as const,
      message: "Tính năng đăng ký hoạt động đang tạm thời không khả dụng.",
    };
  }

  const auth = await getCurrentAuthUserResult(client);

  if (!auth.user) {
    return {
      ok: false as const,
      message: "Cần đăng nhập bằng tài khoản TDMU để đăng ký hoạt động.",
    };
  }

  if (isMissingStudentProfileFallback(auth)) {
    return {
      ok: false as const,
      message: MISSING_STUDENT_PROFILE_MESSAGE,
    };
  }

  if (auth.user.role !== "student") {
    return {
      ok: false as const,
      message: "Chỉ tài khoản sinh viên TDMU mới có thể đăng ký hoạt động.",
    };
  }

  return {
    ok: true as const,
    client,
    userId: auth.user.id,
  };
}

function registrationActionError(error: unknown, fallback: string): RegistrationActionResult {
  if (error instanceof RegistrationRepositoryError) {
    return {
      ok: false,
      message: error.message,
    };
  }

  return {
    ok: false,
    message: fallback,
  };
}

function revalidateRegistrationPaths() {
  revalidatePath("/");
  revalidatePath("/registrations");
}

"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  listSavedActivityIdsAction,
  saveActivityAction,
  unsaveActivityAction,
} from "@/app/saved/actions";
import {
  cancelRegistrationAction,
  listMyRegistrationsAction,
  markAttendedAction,
  registerForActivityAction,
} from "@/app/registrations/actions";
import {
  addEvidenceAction,
  deleteEvidenceAction,
  getEvidenceSignedUrlAction,
  listMyEvidenceAction,
  replaceEvidenceAction,
} from "@/app/activities/[slug]/evidence-actions";
import {
  validateEvidenceUpload,
  type EvidenceValidationResult,
} from "@/lib/participation-evidence";
import {
  activities as seedActivities,
  categories as seedCategories,
  faculties as seedFaculties,
  getOrganizationById,
  organizations as seedOrganizations,
} from "@/data/activities";
import {
  activityFromForm,
  mergeActivities,
  setActivityStatus,
  type ActivityFormInput,
} from "@/lib/activity-store";
import { getProductionActivityIdErrorMessage } from "@/lib/activity-id";
import {
  createDevAdminUser,
  createStudentUser,
  DEV_ADMIN_ACCOUNT,
  isLocalDemoSession,
  type AuthUser,
  type LocalUserRecord,
} from "@/lib/auth";
import {
  getSupabaseAuthUserWithProfile,
  onSupabaseAuthSessionChange,
  signOutSupabaseBrowser,
} from "@/lib/supabase/client";
import { isDemoModeAllowed } from "@/lib/demo-mode";
import { isRegistrationOpen } from "@/lib/registration-status";
import { normalizeSlug } from "@/lib/taxonomy";
import type {
  Activity,
  ActivityCategory,
  ActivityStatus,
  EvidenceMimeType,
  Faculty,
  Organization,
  EvidenceReviewStatus,
  ParticipationEvidence,
  Registration,
  RegistrationStatus,
  ReviewerEvidence,
  SourceImport,
} from "@/lib/types";

type AppDataContextValue = {
  activities: Activity[];
  categories: ActivityCategory[];
  faculties: Faculty[];
  localActivities: Activity[];
  localCategories: ActivityCategory[];
  localOrganizations: Organization[];
  organizations: Organization[];
  savedActivityIds: string[];
  registrations: Registration[];
  session: AuthUser | null;
  sourceImports: SourceImport[];
  login: (email: string, password: string) => { ok: true } | { ok: false; message: string };
  logout: () => void;
  registerStudent: (
    email: string,
    password: string,
    name?: string,
  ) => { ok: true } | { ok: false; message: string };
  saveActivity: (input: ActivityFormInput, existingId?: string) => Activity;
  deleteDraftActivity: (activityId: string) => DemoActivityDeleteResult;
  saveDemoCategory: (input: DemoActivityCategoryInput, existingId?: string) => ActivityCategory;
  saveDemoOrganization: (input: DemoOrganizationInput, existingId?: string) => Organization;
  toggleSavedActivity: (activityId: string) => Promise<SavedActivityToggleResult>;
  saveSourceImport: (input: Omit<SourceImport, "id" | "createdAt">) => SourceImport;
  updateActivityStatus: (activityId: string, status: ActivityStatus) => void;
  getActivityById: (id: string) => Activity | undefined;
  isActivitySaved: (activityId: string) => boolean;
  getRegistrationForActivity: (activityId: string) => Registration | null;
  registerForActivity: (activityId: string, activitySnapshot?: Activity) => Promise<RegistrationActionOutcome>;
  cancelRegistration: (activityId: string) => Promise<RegistrationActionOutcome>;
  markActivityAttended: (activityId: string) => Promise<RegistrationActionOutcome>;
  listEvidence: (activityId: string) => Promise<EvidenceListOutcome>;
  addEvidence: (activityId: string, file: File) => Promise<EvidenceMutationOutcome>;
  replaceEvidence: (
    activityId: string,
    evidenceId: string,
    file: File,
  ) => Promise<EvidenceMutationOutcome>;
  deleteEvidence: (evidenceId: string) => Promise<EvidenceActionOutcome>;
  getEvidenceSignedUrl: (evidenceId: string) => Promise<EvidenceSignedUrlOutcome>;
  reviewEvidence: ReviewerEvidence[];
  updateDemoEvidenceReview: (input: DemoEvidenceReviewInput) => DemoEvidenceReviewOutcome;
};

export type EvidenceListOutcome =
  | { ok: true; evidence: ParticipationEvidence[]; mode: "production" | "demo" }
  | { ok: false; message: string };

export type EvidenceMutationOutcome =
  | { ok: true; evidence: ParticipationEvidence; mode: "production" | "demo"; message: string }
  | { ok: false; message: string };

export type EvidenceActionOutcome =
  | { ok: true; mode: "production" | "demo"; message: string }
  | { ok: false; message: string };

export type EvidenceSignedUrlOutcome =
  | { ok: true; url: string; fileName: string; mode: "production" | "demo" }
  | { ok: false; message: string };

export type DemoEvidenceReviewInput = {
  evidenceId: string;
  status: EvidenceReviewStatus;
};

export type DemoEvidenceReviewOutcome =
  | { ok: true; evidence: ReviewerEvidence; message: string }
  | { ok: false; message: string };

export type DemoActivityDeleteResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export type DemoOrganizationInput = Pick<Organization, "name" | "slug" | "type" | "fanpageUrl" | "avatarUrl"> & {
  isActive: boolean;
};

export type DemoActivityCategoryInput = Pick<ActivityCategory, "name" | "slug"> & {
  isActive: boolean;
};

export type RegistrationActionOutcome =
  | {
      ok: true;
      status: RegistrationStatus;
      mode: "production" | "demo";
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export type SavedActivityToggleResult =
  | {
      ok: true;
      saved: boolean;
      mode: "production" | "demo";
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

const AppDataContext = createContext<AppDataContextValue | null>(null);

// Demo / localStorage fallback is only reachable in dev/test/preview. In a real
// production runtime this is false, so no demo session, demo login, local CRUD,
// or local saved list is ever read or written. Supabase is the source of truth.
const DEMO_MODE_ALLOWED = isDemoModeAllowed();

const LOCAL_ACTIVITIES_KEY = "tdmu.localActivities.v1";
const LOCAL_CATEGORIES_KEY = "tdmu.localCategories.v1";
const LOCAL_ORGANIZATIONS_KEY = "tdmu.localOrganizations.v1";
const LOCAL_SOURCE_IMPORTS_KEY = "tdmu.localSourceImports.v1";
const LOCAL_USERS_KEY = "tdmu.localUsers.v1";
const LOCAL_SESSION_KEY = "tdmu.session.v1";
const LOCAL_SAVED_ACTIVITIES_KEY = "tdmu.localSavedActivities.v1";
const LOCAL_REGISTRATIONS_KEY = "tdmu.localRegistrations.v1";
const LOCAL_EVIDENCE_KEY = "tdmu.localEvidence.v1";

type AppDataProviderProps = {
  children: React.ReactNode;
  initialCategories?: ActivityCategory[];
  initialFaculties?: Faculty[];
  initialOrganizations?: Organization[];
  initialSession?: AuthUser | null;
  initialSavedActivityIds?: string[];
  initialRegistrations?: Registration[];
};

export function AppDataProvider({
  children,
  initialCategories = [],
  initialFaculties = [],
  initialOrganizations = [],
  initialSavedActivityIds = [],
  initialRegistrations = [],
  initialSession = null,
}: AppDataProviderProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  // Avoid writing a transient null session before Supabase/browser auth has answered.
  const [supabaseHydrated, setSupabaseHydrated] = useState(Boolean(initialSession));
  const [localActivities, setLocalActivities] = useState<Activity[]>([]);
  const [localCategories, setLocalCategories] = useState<ActivityCategory[]>([]);
  const [localOrganizations, setLocalOrganizations] = useState<Organization[]>([]);
  const [sourceImports, setSourceImports] = useState<SourceImport[]>([]);
  const [localUsers, setLocalUsers] = useState<LocalUserRecord[]>([]);
  const [session, setSession] = useState<AuthUser | null>(() => {
    if (initialSession) return initialSession;
    if (typeof window === "undefined" || !DEMO_MODE_ALLOWED) return null;

    return readJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
  });
  const [productionSavedActivityIds, setProductionSavedActivityIds] = useState<string[]>(
    initialSavedActivityIds,
  );
  const [localSavedActivities, setLocalSavedActivities] = useState<Record<string, string[]>>({});
  const [productionRegistrations, setProductionRegistrations] =
    useState<Registration[]>(initialRegistrations);
  const [localRegistrations, setLocalRegistrations] = useState<Record<string, Registration[]>>({});
  const [localEvidence, setLocalEvidence] = useState<Record<string, ParticipationEvidence[]>>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (DEMO_MODE_ALLOWED) {
        setLocalActivities(readJson<Activity[]>(LOCAL_ACTIVITIES_KEY, []));
        setLocalCategories(readJson<ActivityCategory[]>(LOCAL_CATEGORIES_KEY, []));
        setLocalOrganizations(readJson<Organization[]>(LOCAL_ORGANIZATIONS_KEY, []));
        setSourceImports(readJson<SourceImport[]>(LOCAL_SOURCE_IMPORTS_KEY, []));
        setLocalUsers(readJson<LocalUserRecord[]>(LOCAL_USERS_KEY, []));
        setLocalSavedActivities(readJson<Record<string, string[]>>(LOCAL_SAVED_ACTIVITIES_KEY, {}));
        setLocalRegistrations(readJson<Record<string, Registration[]>>(LOCAL_REGISTRATIONS_KEY, {}));
        setLocalEvidence(readJson<Record<string, ParticipationEvidence[]>>(LOCAL_EVIDENCE_KEY, {}));
        // Keep a server-derived session over any stale local demo session.
        const storedSession = readJson<AuthUser | null>(LOCAL_SESSION_KEY, null);
        setSession((current) => current ?? storedSession);
      }
      setMounted(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!DEMO_MODE_ALLOWED || session) return;

    const timer = window.setTimeout(() => {
      const storedSession = readJson<AuthUser | null>(LOCAL_SESSION_KEY, null);

      if (storedSession) {
        setSession((current) => current ?? storedSession);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [pathname, session]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_ACTIVITIES_KEY, localActivities);
  }, [localActivities, mounted]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_CATEGORIES_KEY, localCategories);
  }, [localCategories, mounted]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_ORGANIZATIONS_KEY, localOrganizations);
  }, [localOrganizations, mounted]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_SOURCE_IMPORTS_KEY, sourceImports);
  }, [mounted, sourceImports]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_USERS_KEY, localUsers);
  }, [localUsers, mounted]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_SAVED_ACTIVITIES_KEY, localSavedActivities);
  }, [localSavedActivities, mounted]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_REGISTRATIONS_KEY, localRegistrations);
  }, [localRegistrations, mounted]);

  useEffect(() => {
    if (mounted && DEMO_MODE_ALLOWED) writeJson(LOCAL_EVIDENCE_KEY, localEvidence);
  }, [localEvidence, mounted]);

  // Persist only after the auth source is known.
  useEffect(() => {
    if (mounted && supabaseHydrated && DEMO_MODE_ALLOWED && session) {
      writeJson(LOCAL_SESSION_KEY, session);
    }
  }, [mounted, supabaseHydrated, session]);

  useEffect(() => {
    if (!mounted) return;

    let active = true;

    void getSupabaseAuthUserWithProfile().then((authProfile) => {
      if (!active) return;

      setSession((current) => {
        if (current && isLocalDemoSession(current)) return current;
        if (authProfile) return authProfile;
        if (initialSession && current?.id === initialSession.id) return current;
        return authProfile;
      });
      setSupabaseHydrated(true);
    });

    const unsubscribe = onSupabaseAuthSessionChange((authProfile, event) => {
      if (!active) return;

      setSession((current) => {
        if (event === "SIGNED_OUT") {
          return current && isLocalDemoSession(current) ? current : null;
        }
        if (current && isLocalDemoSession(current)) return current;
        if (authProfile) return authProfile;
        if (initialSession && event === "INITIAL_SESSION") return current;
        return authProfile;
      });
      setSupabaseHydrated(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [initialSession, mounted]);

  useEffect(() => {
    if (!mounted || !supabaseHydrated || !session || isLocalDemoSession(session)) return;

    let active = true;

    void listSavedActivityIdsAction().then((result) => {
      if (!active || !result.ok || !result.savedActivityIds) return;
      setProductionSavedActivityIds(result.savedActivityIds);
    });

    void listMyRegistrationsAction().then((result) => {
      if (!active || !result.ok) return;
      setProductionRegistrations(result.registrations);
    });

    return () => {
      active = false;
    };
  }, [mounted, session, supabaseHydrated]);

  const activities = useMemo(
    () => mergeActivities(seedActivities, localActivities),
    [localActivities],
  );
  const runtimeCategories = useMemo(() => {
    const baseCategories =
      initialCategories.length > 0 ? initialCategories : DEMO_MODE_ALLOWED ? seedCategories : [];

    return DEMO_MODE_ALLOWED
      ? mergeCategories(baseCategories, localCategories)
      : baseCategories;
  }, [initialCategories, localCategories]);
  const runtimeFaculties = useMemo(
    () => initialFaculties.length > 0 ? initialFaculties : DEMO_MODE_ALLOWED ? seedFaculties : [],
    [initialFaculties],
  );
  const runtimeOrganizations = useMemo(() => {
    const baseOrganizations =
      initialOrganizations.length > 0 ? initialOrganizations : DEMO_MODE_ALLOWED ? seedOrganizations : [];

    return DEMO_MODE_ALLOWED
      ? mergeOrganizations(baseOrganizations, localOrganizations)
      : baseOrganizations;
  }, [initialOrganizations, localOrganizations]);
  const savedActivityIds = useMemo(() => {
    if (!session) {
      return [];
    }

    if (isLocalDemoSession(session)) {
      return localSavedActivities[session.id] ?? [];
    }

    return productionSavedActivityIds;
  }, [localSavedActivities, productionSavedActivityIds, session]);

  const registrations = useMemo(() => {
    if (!session) {
      return [];
    }

    if (isLocalDemoSession(session)) {
      return localRegistrations[session.id] ?? [];
    }

    return productionRegistrations;
  }, [localRegistrations, productionRegistrations, session]);

  const reviewEvidence = useMemo<ReviewerEvidence[]>(() => {
    if (!session || (session.role !== "admin" && session.role !== "organizer")) {
      return [];
    }

    if (!isLocalDemoSession(session)) {
      return [];
    }

    return Object.values(localEvidence)
      .flat()
      .map((item) => demoEvidenceToReviewerEvidence(item, activities, runtimeOrganizations));
  }, [activities, localEvidence, runtimeOrganizations, session]);

  const applyLocalRegistration = (
    userId: string,
    activityId: string,
    status: RegistrationStatus,
  ) => {
    setLocalRegistrations((current) => {
      const userRegistrations = current[userId] ?? [];
      const existing = userRegistrations.find((item) => item.activityId === activityId);
      const nowIso = new Date().toISOString();
      const nextRegistration: Registration = {
        id: existing?.id ?? createLocalRegistrationId(),
        userId,
        activityId,
        status,
        registeredAt: existing?.registeredAt ?? nowIso,
        cancelledAt: status === "cancelled" ? nowIso : status === "registered" ? undefined : existing?.cancelledAt,
        attendedAt: status === "attended" ? nowIso : status === "registered" ? undefined : existing?.attendedAt,
      };

      const withoutCurrent = userRegistrations.filter((item) => item.activityId !== activityId);

      return {
        ...current,
        [userId]: [nextRegistration, ...withoutCurrent],
      };
    });
  };

  const mergeProductionRegistration = (registration: Registration) => {
    setProductionRegistrations((current) => {
      const withoutCurrent = current.filter(
        (item) => item.activityId !== registration.activityId,
      );

      return [registration, ...withoutCurrent];
    });
  };

  const updateDemoEvidenceReview = useCallback((input: DemoEvidenceReviewInput): DemoEvidenceReviewOutcome => {
    if (!session || (session.role !== "admin" && session.role !== "organizer")) {
      return { ok: false, message: "Chi reviewer moi co the cap nhat review minh chung." };
    }

    if (!isLocalDemoSession(session)) {
      return { ok: false, message: "Review demo chi kha dung trong che do dung thu." };
    }

    const ownerEntry = Object.entries(localEvidence).find(([, evidence]) =>
      evidence.some((item) => item.id === input.evidenceId),
    );

    if (!ownerEntry) {
      return { ok: false, message: "Khong tim thay minh chung demo de review." };
    }

    const [ownerId, ownerEvidence] = ownerEntry;
    const nowIso = new Date().toISOString();
    const updated = ownerEvidence.map((item) =>
      item.id === input.evidenceId
        ? {
            ...item,
            reviewStatus: input.status,
            reviewedAt: nowIso,
          }
        : item,
    );
    const updatedItem = updated.find((item) => item.id === input.evidenceId);

    if (!updatedItem) {
      return { ok: false, message: "Khong tim thay minh chung demo de review." };
    }

    setLocalEvidence((current) => ({
      ...current,
      [ownerId]: updated,
    }));

    return {
      ok: true,
      evidence: demoEvidenceToReviewerEvidence(updatedItem, activities, runtimeOrganizations),
      message: "Da cap nhat review minh chung (du lieu demo).",
    };
  }, [activities, localEvidence, runtimeOrganizations, session]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      activities,
      categories: runtimeCategories,
      faculties: runtimeFaculties,
      localActivities,
      localCategories,
      localOrganizations,
      organizations: runtimeOrganizations,
      savedActivityIds,
      registrations,
      reviewEvidence,
      session,
      sourceImports,
      login(email, password) {
        if (!DEMO_MODE_ALLOWED) {
          return {
            ok: false,
            message: "Đăng nhập quản trị viên được thực hiện qua hệ thống, không qua tài khoản dùng thử.",
          };
        }

        const normalizedEmail = email.trim().toLowerCase();
        const users = [createDevAdminUser(), ...localUsers];
        const user = users.find(
          (candidate) => candidate.email === normalizedEmail && candidate.password === password,
        );

        if (!user) {
          return {
            ok: false,
            message: `Không tìm thấy tài khoản demo. Admin dev: ${DEV_ADMIN_ACCOUNT.email}`,
          };
        }

        setSession(toAuthUser(user));
        return { ok: true };
      },
      logout() {
        setSession(null);
        setSupabaseHydrated(true);
        if (DEMO_MODE_ALLOWED && typeof window !== "undefined") {
          window.localStorage.removeItem(LOCAL_SESSION_KEY);
        }
        void signOutSupabaseBrowser();
      },
      registerStudent(email, password, name) {
        if (!DEMO_MODE_ALLOWED) {
          return {
            ok: false,
            message: "Vui lòng đăng nhập sinh viên bằng Google account TDMU.",
          };
        }

        try {
          const user = createStudentUser(email, password, name);
          const existingUser = localUsers.find((candidate) => candidate.email === user.email);

          if (existingUser && (existingUser.password !== password || existingUser.role !== "student")) {
            return { ok: false, message: "Email này đã tồn tại trong dữ liệu demo nhưng mật khẩu không đúng." };
          }

          if (existingUser) {
            setSession(toAuthUser(existingUser));
            return { ok: true };
          }

          setLocalUsers((current) => [...current, user]);
          setSession(toAuthUser(user));
          return { ok: true };
        } catch (error) {
          return { ok: false, message: error instanceof Error ? error.message : "Không thể đăng ký." };
        }
      },
      saveActivity(input, existingId) {
        const existing = activities.find((activity) => activity.id === existingId);
        const activity = activityFromForm(input, existing);

        setLocalActivities((current) => {
          const withoutCurrent = current.filter((item) => item.id !== activity.id);
          return [...withoutCurrent, activity];
        });

        return activity;
      },
      deleteDraftActivity(activityId) {
        const existing = activities.find((activity) => activity.id === activityId);

        if (!existing) {
          return { ok: false, message: "Không tìm thấy bản nháp cần xóa." };
        }

        if (existing.status !== "draft") {
          return { ok: false, message: "Chỉ có thể xóa hoạt động đang ở trạng thái bản nháp." };
        }

        const hasStudentData =
          Object.values(localSavedActivities).some((ids) => ids.includes(activityId)) ||
          Object.values(localRegistrations).some((items) =>
            items.some((registration) => registration.activityId === activityId),
          ) ||
          Object.values(localEvidence).some((items) =>
            items.some((evidence) => evidence.activityId === activityId),
          );

        if (hasStudentData) {
          return {
            ok: false,
            message: "Chỉ xóa bản nháp chưa có dữ liệu sinh viên liên quan.",
          };
        }

        setLocalActivities((current) => current.filter((item) => item.id !== activityId));

        return { ok: true, message: "Đã xóa bản nháp." };
      },
      saveDemoCategory(input, existingId) {
        const category: ActivityCategory = {
          id: existingId ?? createLocalCategoryId(input, runtimeCategories),
          name: input.name.trim(),
          slug: normalizeSlug(input.slug || input.name),
          isActive: input.isActive,
        };

        setLocalCategories((current) => {
          const withoutCurrent = current.filter((item) => item.id !== category.id);
          return [...withoutCurrent, category];
        });

        return category;
      },
      saveDemoOrganization(input, existingId) {
        const organization: Organization = {
          id: existingId ?? createLocalOrganizationId(input, runtimeOrganizations),
          name: input.name.trim(),
          slug: normalizeSlug(input.slug || input.name),
          type: input.type,
          fanpageUrl: cleanOptionalDemoString(input.fanpageUrl),
          avatarUrl: cleanOptionalDemoString(input.avatarUrl),
          isActive: input.isActive,
        };

        setLocalOrganizations((current) => {
          const withoutCurrent = current.filter((item) => item.id !== organization.id);
          return [...withoutCurrent, organization];
        });

        return organization;
      },
      async toggleSavedActivity(activityId) {
        if (!session) {
          return {
            ok: false,
            message: "Cần đăng nhập bằng tài khoản TDMU để lưu hoạt động.",
          };
        }

        const currentlySaved = savedActivityIds.includes(activityId);

        if (isLocalDemoSession(session)) {
          const nextSaved = !currentlySaved;

          setLocalSavedActivities((current) => ({
            ...current,
            [session.id]: nextSaved
              ? uniqueIds([...(current[session.id] ?? []), activityId])
              : (current[session.id] ?? []).filter((id) => id !== activityId),
          }));

          return {
            ok: true,
            saved: nextSaved,
            mode: "demo",
            message: "Đã cập nhật danh sách hoạt động đã lưu.",
          };
        }

        const activityIdErrorMessage = getProductionActivityIdErrorMessage(activityId);

        if (activityIdErrorMessage) {
          return {
            ok: false,
            message: activityIdErrorMessage,
          };
        }

        const result = currentlySaved
          ? await unsaveActivityAction(activityId)
          : await saveActivityAction(activityId);

        if (!result.ok) {
          return result;
        }

        setProductionSavedActivityIds((current) =>
          result.saved
            ? uniqueIds([...current, activityId])
            : current.filter((id) => id !== activityId),
        );

        return {
          ok: true,
          saved: result.saved,
          mode: "production",
          message: result.message,
        };
      },
      saveSourceImport(input) {
        const sourceImport: SourceImport = {
          ...input,
          id: createLocalSourceImportId(),
          createdAt: new Date().toISOString(),
        };

        setSourceImports((current) => [sourceImport, ...current]);
        return sourceImport;
      },
      updateActivityStatus(activityId, status) {
        const existing = activities.find((activity) => activity.id === activityId);
        if (!existing) return;

        const updated = setActivityStatus(existing, status);
        setLocalActivities((current) => {
          const withoutCurrent = current.filter((item) => item.id !== updated.id);
          return [...withoutCurrent, updated];
        });
      },
      getActivityById(id) {
        return activities.find((activity) => activity.id === id);
      },
      isActivitySaved(activityId) {
        return savedActivityIds.includes(activityId);
      },
      getRegistrationForActivity(activityId) {
        return registrations.find((registration) => registration.activityId === activityId) ?? null;
      },
      async registerForActivity(activityId, activitySnapshot) {
        if (!session) {
          return {
            ok: false,
            message: "Cần đăng nhập bằng tài khoản TDMU để đăng ký hoạt động.",
          };
        }

        if (session.role !== "student") {
          return {
            ok: false,
            message: "Chỉ tài khoản sinh viên TDMU mới có thể đăng ký hoạt động.",
          };
        }

        if (isLocalDemoSession(session)) {
          const activity =
            activitySnapshot?.id === activityId
              ? activitySnapshot
              : activities.find((item) => item.id === activityId);

          if (!activity || !isRegistrationOpen(activity)) {
            return { ok: false, message: "Hoạt động đã đóng đăng ký." };
          }

          applyLocalRegistration(session.id, activityId, "registered");

          return {
            ok: true,
            status: "registered",
            mode: "demo",
            message: "Đã đăng ký hoạt động.",
          };
        }

        const result = await registerForActivityAction(activityId);

        if (!result.ok) {
          return result;
        }

        if (result.registration) {
          mergeProductionRegistration(result.registration);
        }

        return {
          ok: true,
          status: result.registration?.status ?? "registered",
          mode: "production",
          message: result.message,
        };
      },
      async cancelRegistration(activityId) {
        if (!session) {
          return { ok: false, message: "Cần đăng nhập bằng tài khoản TDMU." };
        }

        if (session.role !== "student") {
          return {
            ok: false,
            message: "Chỉ tài khoản sinh viên TDMU mới có thể hủy đăng ký.",
          };
        }

        if (isLocalDemoSession(session)) {
          applyLocalRegistration(session.id, activityId, "cancelled");

          return {
            ok: true,
            status: "cancelled",
            mode: "demo",
            message: "Đã hủy đăng ký.",
          };
        }

        const result = await cancelRegistrationAction(activityId);

        if (!result.ok) {
          return result;
        }

        if (result.registration) {
          mergeProductionRegistration(result.registration);
        }

        return {
          ok: true,
          status: result.registration?.status ?? "cancelled",
          mode: "production",
          message: result.message,
        };
      },
      async markActivityAttended(activityId) {
        if (!session) {
          return { ok: false, message: "Cần đăng nhập bằng tài khoản TDMU." };
        }

        if (session.role !== "student") {
          return {
            ok: false,
            message: "Chỉ tài khoản sinh viên TDMU mới có thể đánh dấu đã tham gia.",
          };
        }

        if (isLocalDemoSession(session)) {
          applyLocalRegistration(session.id, activityId, "attended");

          return {
            ok: true,
            status: "attended",
            mode: "demo",
            message: "Đã đánh dấu đã tham gia (ghi chú cá nhân).",
          };
        }

        const result = await markAttendedAction(activityId);

        if (!result.ok) {
          return result;
        }

        if (result.registration) {
          mergeProductionRegistration(result.registration);
        }

        return {
          ok: true,
          status: result.registration?.status ?? "attended",
          mode: "production",
          message: result.message,
        };
      },
      async listEvidence(activityId) {
        if (!session || session.role !== "student") {
          return { ok: true, evidence: [], mode: isLocalDemoSession(session ?? ({} as AuthUser)) ? "demo" : "production" };
        }

        if (isLocalDemoSession(session)) {
          const evidence = (localEvidence[session.id] ?? []).filter(
            (item) => item.activityId === activityId,
          );

          return { ok: true, evidence, mode: "demo" };
        }

        const result = await listMyEvidenceAction(activityId);

        if (!result.ok) {
          return result;
        }

        return { ok: true, evidence: result.evidence, mode: "production" };
      },
      async addEvidence(activityId, file) {
        if (!session) {
          return { ok: false, message: "Cần đăng nhập bằng tài khoản TDMU để lưu minh chứng." };
        }

        if (session.role !== "student") {
          return {
            ok: false,
            message: "Chỉ tài khoản sinh viên TDMU mới có thể lưu minh chứng cá nhân.",
          };
        }

        if (isLocalDemoSession(session)) {
          const existing = (localEvidence[session.id] ?? []).filter(
            (item) => item.activityId === activityId,
          );
          const totalBytes = (localEvidence[session.id] ?? []).reduce(
            (total, item) => total + item.sizeBytes,
            0,
          );
          const validation: EvidenceValidationResult = validateEvidenceUpload({
            mimeType: file.type,
            sizeBytes: file.size,
            existingCount: existing.length,
            existingTotalBytes: totalBytes,
          });

          if (!validation.ok) {
            return { ok: false, message: validation.message };
          }

          const evidence: ParticipationEvidence = {
            id: createLocalEvidenceId(),
            userId: session.id,
            activityId,
            storagePath: `evidence/${session.id}/${activityId}/${createLocalEvidenceId()}-${file.name}`,
            fileName: file.name,
            mimeType: validation.mimeType as EvidenceMimeType,
            sizeBytes: file.size,
            createdAt: new Date().toISOString(),
            reviewStatus: "pending",
          };

          setLocalEvidence((current) => ({
            ...current,
            [session.id]: [evidence, ...(current[session.id] ?? [])],
          }));

          return {
            ok: true,
            evidence,
            mode: "demo",
            message: "Đã lưu minh chứng cá nhân (dữ liệu demo).",
          };
        }

        const formData = new FormData();
        formData.set("file", file);
        const result = await addEvidenceAction(activityId, formData);

        if (!result.ok || !result.evidence) {
          return result.ok
            ? { ok: false, message: "Không thể lưu minh chứng." }
            : result;
        }

        return {
          ok: true,
          evidence: result.evidence,
          mode: "production",
          message: result.message,
        };
      },
      async replaceEvidence(activityId, evidenceId, file) {
        if (!session) {
          return { ok: false, message: "Cần đăng nhập bằng tài khoản TDMU để lưu minh chứng." };
        }

        if (session.role !== "student") {
          return {
            ok: false,
            message: "Chỉ tài khoản sinh viên TDMU mới có thể lưu minh chứng cá nhân.",
          };
        }

        if (isLocalDemoSession(session)) {
          const userEvidence = localEvidence[session.id] ?? [];
          const existingItem = userEvidence.find(
            (item) => item.id === evidenceId && item.activityId === activityId,
          );

          if (!existingItem) {
            return { ok: false, message: "Không tìm thấy minh chứng cần thay." };
          }

          const totalBytesWithoutCurrent = userEvidence
            .filter((item) => item.id !== evidenceId)
            .reduce((total, item) => total + item.sizeBytes, 0);
          const existingCountWithoutCurrent = userEvidence.filter(
            (item) => item.activityId === activityId && item.id !== evidenceId,
          ).length;
          const validation: EvidenceValidationResult = validateEvidenceUpload({
            mimeType: file.type,
            sizeBytes: file.size,
            existingCount: existingCountWithoutCurrent,
            existingTotalBytes: totalBytesWithoutCurrent,
          });

          if (!validation.ok) {
            return { ok: false, message: validation.message };
          }

          const evidence: ParticipationEvidence = {
            ...existingItem,
            storagePath: `evidence/${session.id}/${activityId}/${createLocalEvidenceId()}-${file.name}`,
            fileName: file.name,
            mimeType: validation.mimeType as EvidenceMimeType,
            sizeBytes: file.size,
            createdAt: new Date().toISOString(),
            reviewStatus: "pending",
            reviewedAt: undefined,
          };

          setLocalEvidence((current) => ({
            ...current,
            [session.id]: (current[session.id] ?? []).map((item) =>
              item.id === evidenceId ? evidence : item,
            ),
          }));

          return {
            ok: true,
            evidence,
            mode: "demo",
            message: "Đã thay tệp minh chứng cá nhân (dữ liệu demo).",
          };
        }

        const formData = new FormData();
        formData.set("file", file);
        const result = await replaceEvidenceAction(activityId, evidenceId, formData);

        if (!result.ok || !result.evidence) {
          return result.ok
            ? { ok: false, message: "Không thể thay tệp minh chứng." }
            : result;
        }

        return {
          ok: true,
          evidence: result.evidence,
          mode: "production",
          message: result.message,
        };
      },
      async deleteEvidence(evidenceId) {
        if (!session || session.role !== "student") {
          return { ok: false, message: "Chỉ tài khoản sinh viên TDMU mới có thể xóa minh chứng." };
        }

        if (isLocalDemoSession(session)) {
          setLocalEvidence((current) => ({
            ...current,
            [session.id]: (current[session.id] ?? []).filter((item) => item.id !== evidenceId),
          }));

          return { ok: true, mode: "demo", message: "Đã xóa minh chứng (dữ liệu demo)." };
        }

        const result = await deleteEvidenceAction(evidenceId);

        if (!result.ok) {
          return result;
        }

        return { ok: true, mode: "production", message: result.message };
      },
      async getEvidenceSignedUrl(evidenceId) {
        if (!session || session.role !== "student") {
          return { ok: false, message: "Không có quyền xem minh chứng này." };
        }

        if (isLocalDemoSession(session)) {
          return { ok: false, message: "Bản xem trước minh chứng không khả dụng trong chế độ demo." };
        }

        const result = await getEvidenceSignedUrlAction(evidenceId);

        if (!result.ok) {
          return result;
        }

        return { ok: true, url: result.url, fileName: result.fileName, mode: "production" };
      },
      updateDemoEvidenceReview,
    }),
    [
      activities,
      localActivities,
      localCategories,
      localEvidence,
      localOrganizations,
      localRegistrations,
      localSavedActivities,
      localUsers,
      runtimeCategories,
      runtimeFaculties,
      runtimeOrganizations,
      registrations,
      reviewEvidence,
      savedActivityIds,
      session,
      sourceImports,
      updateDemoEvidenceReview,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);

  if (!context) {
    throw new Error("useAppData must be used inside AppDataProvider");
  }

  return context;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;

  if (value === null) {
    window.localStorage.removeItem(key);
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

function toAuthUser(user: LocalUserRecord): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

function createLocalSourceImportId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `source-${globalThis.crypto.randomUUID()}`;
  }

  return `source-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createLocalCategoryId(input: DemoActivityCategoryInput, categories: ActivityCategory[]) {
  const baseSlug = normalizeSlug(input.slug || input.name) || "chu-de";
  const existingIds = new Set(categories.map((category) => category.id));
  let candidate = `local-cat-${baseSlug}`;
  let counter = 2;

  while (existingIds.has(candidate)) {
    candidate = `local-cat-${baseSlug}-${counter}`;
    counter += 1;
  }

  return candidate;
}

function createLocalOrganizationId(input: DemoOrganizationInput, organizations: Organization[]) {
  const baseSlug = normalizeSlug(input.slug || input.name) || "don-vi";
  const existingIds = new Set(organizations.map((organization) => organization.id));
  let candidate = `local-org-${baseSlug}`;
  let counter = 2;

  while (existingIds.has(candidate)) {
    candidate = `local-org-${baseSlug}-${counter}`;
    counter += 1;
  }

  return candidate;
}

function createLocalRegistrationId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `registration-${globalThis.crypto.randomUUID()}`;
  }

  return `registration-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function createLocalEvidenceId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `evidence-${globalThis.crypto.randomUUID()}`;
  }

  return `evidence-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function demoEvidenceToReviewerEvidence(
  evidence: ParticipationEvidence,
  activities: Activity[],
  organizations: Organization[],
): ReviewerEvidence {
  const activity = activities.find((item) => item.id === evidence.activityId);
  const organization = activity ? getOrganizationById(activity.organizationId, organizations) : undefined;
  const studentEmail = evidence.userId.startsWith("student-")
    ? evidence.userId.slice("student-".length)
    : evidence.userId;

  return {
    ...evidence,
    reviewStatus: evidence.reviewStatus ?? "pending",
    activityTitle: activity?.title ?? "Hoat dong demo",
    activitySlug: activity?.slug ?? "",
    organizationName: organization?.name ?? "TDMU",
    studentEmail,
    studentDisplayName: studentEmail.split("@")[0],
  };
}

function mergeOrganizations(baseOrganizations: Organization[], localOrganizations: Organization[]) {
  const byId = new Map<string, Organization>();

  for (const organization of baseOrganizations) {
    byId.set(organization.id, organization);
  }

  for (const organization of localOrganizations) {
    for (const [id, existing] of byId) {
      if (id !== organization.id && existing.slug === organization.slug) {
        byId.delete(id);
      }
    }
    byId.set(organization.id, organization);
  }

  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

function mergeCategories(baseCategories: ActivityCategory[], localCategories: ActivityCategory[]) {
  const byId = new Map<string, ActivityCategory>();

  for (const category of baseCategories) {
    byId.set(category.id, category);
  }

  for (const category of localCategories) {
    for (const [id, existing] of byId) {
      if (id !== category.id && existing.slug === category.slug) {
        byId.delete(id);
      }
    }
    byId.set(category.id, category);
  }

  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

function cleanOptionalDemoString(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function uniqueIds(ids: string[]) {
  return Array.from(new Set(ids));
}

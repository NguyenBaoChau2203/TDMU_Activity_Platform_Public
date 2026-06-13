import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SavedActivityActions } from "@/components/activity/saved-activity-actions";
import type { AuthUser } from "@/lib/auth";
import type { Activity } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  useAppData: vi.fn(),
}));

vi.mock("@/components/providers/app-data-provider", () => ({
  useAppData: mocks.useAppData,
}));

const studentSession: AuthUser = {
  id: "student-2250001@student.tdmu.edu.vn",
  email: "2250001@student.tdmu.edu.vn",
  name: "Student Demo",
  role: "student",
};

const adminSession: AuthUser = {
  id: "admin-id",
  email: "admin@tdmu.edu.vn",
  name: "Admin",
  role: "admin",
};

const openActivity: Activity = {
  id: "act-1",
  slug: "activity-1",
  title: "Activity 1",
  description: "Activity description",
  organizationId: "org-1",
  categoryId: "cat-1",
  tagIds: [],
  startTime: new Date(Date.now() + 172800000).toISOString(),
  registrationDeadline: new Date(Date.now() + 86400000).toISOString(),
  mode: "offline",
  status: "published",
};

const closedActivity: Activity = {
  ...openActivity,
  registrationDeadline: new Date(Date.now() - 86400000).toISOString(),
};

describe("SavedActivityActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.open = vi.fn();
  });

  it("renders nothing for non-students", () => {
    mocks.useAppData.mockReturnValue({
      session: adminSession,
      markActivityAttended: vi.fn(),
      listEvidence: vi.fn(),
    });

    const { container } = render(
      <SavedActivityActions activity={openActivity} registrationStatus="registered" />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders registration panel for student who has not registered (status null) when registration is open", async () => {
    const registerForActivity = vi.fn().mockResolvedValue({ ok: true });
    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence: vi.fn(),
      registerForActivity,
    });

    render(
      <SavedActivityActions activity={openActivity} registrationStatus={null} />
    );

    expect(screen.getByText("Bạn chưa đăng ký hoạt động này.")).toBeInTheDocument();
    const registerBtn = screen.getByRole("button", { name: /Đăng ký tham gia/i });
    expect(registerBtn).toBeInTheDocument();

    fireEvent.click(registerBtn);
    await waitFor(() => expect(registerForActivity).toHaveBeenCalledWith("act-1", openActivity));
  });

  it("renders registration panel for student who has cancelled when registration is open", async () => {
    const registerForActivity = vi.fn().mockResolvedValue({ ok: true });
    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence: vi.fn(),
      registerForActivity,
    });

    render(
      <SavedActivityActions activity={openActivity} registrationStatus="cancelled" />
    );

    expect(screen.getByText("Bạn chưa đăng ký hoạt động này.")).toBeInTheDocument();
    const registerBtn = screen.getByRole("button", { name: /Đăng ký lại/i });
    expect(registerBtn).toBeInTheDocument();

    fireEvent.click(registerBtn);
    await waitFor(() => expect(registerForActivity).toHaveBeenCalledWith("act-1", openActivity));
  });

  it("renders closed registration button when registration is closed", () => {
    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence: vi.fn(),
    });

    render(
      <SavedActivityActions activity={closedActivity} registrationStatus={null} />
    );

    expect(screen.getByText("Bạn chưa đăng ký hoạt động này.")).toBeInTheDocument();
    const disabledBtn = screen.getByRole("button", { name: /Đã đóng đăng ký/i });
    expect(disabledBtn).toBeInTheDocument();
    expect(disabledBtn).toBeDisabled();
  });

  it("displays registration error if registration action fails", async () => {
    const registerForActivity = vi.fn().mockResolvedValue({ ok: false, message: "Lỗi đăng ký hoạt động!" });
    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence: vi.fn(),
      registerForActivity,
    });

    render(
      <SavedActivityActions activity={openActivity} registrationStatus={null} />
    );

    const registerBtn = screen.getByRole("button", { name: /Đăng ký tham gia/i });
    fireEvent.click(registerBtn);

    await waitFor(() => {
      expect(screen.getByText("Lỗi đăng ký hoạt động!")).toBeInTheDocument();
    });
  });

  it("shows 'Đánh dấu đã tham gia' button when status is registered", async () => {
    const markActivityAttended = vi.fn().mockResolvedValue({ ok: true });
    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended,
      listEvidence: vi.fn().mockResolvedValue({ ok: true, evidence: [] }),
    });

    render(<SavedActivityActions activity={openActivity} registrationStatus="registered" />);

    const button = screen.getByRole("button", { name: /Đánh dấu đã tham gia/i });
    expect(button).toBeInTheDocument();
    expect(screen.queryByText(/Bạn đã đăng ký hoạt động này/i)).not.toBeInTheDocument();

    fireEvent.click(button);
    await waitFor(() => expect(markActivityAttended).toHaveBeenCalledWith("act-1"));
  });

  it("shows 'Upload minh chứng' button when status is attended and no evidence exists", async () => {
    const listEvidence = vi.fn().mockResolvedValue({ ok: true, evidence: [] });
    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence,
    });

    render(<SavedActivityActions activity={openActivity} registrationStatus="attended" />);

    await waitFor(() => {
      expect(screen.getByText("Chưa có minh chứng cho hoạt động này")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Upload minh chứng/i })).toBeInTheDocument();
    });
  });

  it("displays uploaded evidence list and triggers view/delete actions", async () => {
    const mockEvidence = [
      {
        id: "ev-1",
        userId: studentSession.id,
        activityId: "act-1",
        storagePath: "evidence/1.pdf",
        fileName: "proof.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024 * 100,
        createdAt: new Date().toISOString(),
        reviewStatus: "pending",
      },
    ];

    const listEvidence = vi.fn().mockResolvedValue({ ok: true, evidence: mockEvidence });
    const getEvidenceSignedUrl = vi.fn().mockResolvedValue({ ok: true, url: "https://signed.url" });
    const deleteEvidence = vi.fn().mockResolvedValue({ ok: true });

    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence,
      getEvidenceSignedUrl,
      deleteEvidence,
    });

    // Mock confirm dialog
    const confirmSpy = vi.spyOn(window, "confirm").mockImplementation(() => true);

    render(<SavedActivityActions activity={openActivity} registrationStatus="attended" />);

    await waitFor(() => {
      expect(screen.getByText("proof.pdf")).toBeInTheDocument();
      expect(screen.queryByText("Đang chờ review")).not.toBeInTheDocument();
    });

    // View action
    const viewBtn = screen.getByRole("button", { name: /Xem minh chứng/i });
    fireEvent.click(viewBtn);
    await waitFor(() => expect(getEvidenceSignedUrl).toHaveBeenCalledWith("ev-1"));

    // Delete action
    const deleteBtn = screen.getByRole("button", { name: /Xóa minh chứng/i });
    fireEvent.click(deleteBtn);
    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalled();
      expect(deleteEvidence).toHaveBeenCalledWith("ev-1");
    });
  });

  it("uploads a valid file successfully", async () => {
    const listEvidence = vi.fn().mockResolvedValue({ ok: true, evidence: [] });
    const addEvidence = vi.fn().mockResolvedValue({
      ok: true,
      evidence: {
        id: "ev-2",
        userId: studentSession.id,
        activityId: "act-1",
        storagePath: "evidence/2.png",
        fileName: "image.png",
        mimeType: "image/png",
        sizeBytes: 2048,
        createdAt: new Date().toISOString(),
        reviewStatus: "pending",
      },
    });

    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence,
      addEvidence,
    });

    const { container } = render(
      <SavedActivityActions activity={openActivity} registrationStatus="attended" />
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Upload minh chứng/i })).toBeInTheDocument();
    });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeInTheDocument();

    const file = new File(["dummy content"], "image.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(addEvidence).toHaveBeenCalledWith("act-1", file);
      expect(screen.getByText("image.png")).toBeInTheDocument();
    });
  });

  it("shows an error when uploading an invalid file type", async () => {
    const listEvidence = vi.fn().mockResolvedValue({ ok: true, evidence: [] });
    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence,
      addEvidence: vi.fn(),
    });

    const { container } = render(
      <SavedActivityActions activity={openActivity} registrationStatus="attended" />
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Upload minh chứng/i })).toBeInTheDocument();
    });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["dummy content"], "video.mp4", { type: "video/mp4" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(
        screen.getByText("Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc PDF. Không hỗ trợ video.")
      ).toBeInTheDocument();
    });
  });

  it("replaces (edits) an existing evidence file successfully through replaceEvidence at the 1-file limit", async () => {
    const mockEvidence = [
      {
        id: "ev-1",
        userId: studentSession.id,
        activityId: "act-1",
        storagePath: "evidence/1.pdf",
        fileName: "proof.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024 * 100,
        createdAt: new Date().toISOString(),
        reviewStatus: "pending",
      },
    ];

    const listEvidence = vi.fn().mockResolvedValue({ ok: true, evidence: mockEvidence });
    const deleteEvidence = vi.fn();
    const addEvidence = vi.fn();
    const replaceEvidence = vi.fn().mockImplementation(async () => {
      return {
        ok: true,
        evidence: {
          id: "ev-1",
          userId: studentSession.id,
          activityId: "act-1",
          storagePath: "evidence/2.png",
          fileName: "replacement.png",
          mimeType: "image/png",
          sizeBytes: 2048,
          createdAt: new Date().toISOString(),
          reviewStatus: "pending",
        },
      };
    });

    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence,
      deleteEvidence,
      addEvidence,
      replaceEvidence,
    });

    const confirmSpy = vi.spyOn(window, "confirm").mockImplementation(() => true);

    const { container } = render(
      <SavedActivityActions activity={openActivity} registrationStatus="attended" />
    );

    await waitFor(() => {
      expect(screen.getByText("proof.pdf")).toBeInTheDocument();
    });

    const replaceBtn = screen.getByRole("button", { name: /Sửa\/Thay minh chứng/i });
    expect(replaceBtn).toBeInTheDocument();
    fireEvent.click(replaceBtn);

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["dummy content"], "replacement.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith("Bạn có chắc chắn muốn thay thế minh chứng này bằng tệp mới?");
      expect(replaceEvidence).toHaveBeenCalledWith("act-1", "ev-1", file);
      expect(addEvidence).not.toHaveBeenCalled();
      expect(deleteEvidence).not.toHaveBeenCalled();
      expect(screen.getByText("replacement.png")).toBeInTheDocument();
      expect(screen.queryByText("proof.pdf")).not.toBeInTheDocument();
    });
  });

  it("keeps the old evidence if replaceEvidence fails", async () => {
    const mockEvidence = [
      {
        id: "ev-1",
        userId: studentSession.id,
        activityId: "act-1",
        storagePath: "evidence/1.pdf",
        fileName: "proof.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024 * 100,
        createdAt: new Date().toISOString(),
        reviewStatus: "pending",
      },
    ];

    const listEvidence = vi.fn().mockResolvedValue({ ok: true, evidence: mockEvidence });
    const deleteEvidence = vi.fn().mockResolvedValue({ ok: true });
    const addEvidence = vi.fn().mockResolvedValue({
      ok: false,
      message: "Lỗi tải lên minh chứng mới.",
    });
    const replaceEvidence = vi.fn().mockResolvedValue({
      ok: false,
      message: "Lỗi tải lên minh chứng mới.",
    });

    mocks.useAppData.mockReturnValue({
      session: studentSession,
      markActivityAttended: vi.fn(),
      listEvidence,
      deleteEvidence,
      addEvidence,
      replaceEvidence,
    });

    const confirmSpy = vi.spyOn(window, "confirm").mockImplementation(() => true);

    const { container } = render(
      <SavedActivityActions activity={openActivity} registrationStatus="attended" />
    );

    await waitFor(() => {
      expect(screen.getByText("proof.pdf")).toBeInTheDocument();
    });

    const replaceBtn = screen.getByRole("button", { name: /Sửa\/Thay minh chứng/i });
    fireEvent.click(replaceBtn);

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["dummy content"], "replacement.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith("Bạn có chắc chắn muốn thay thế minh chứng này bằng tệp mới?");
      expect(replaceEvidence).toHaveBeenCalledWith("act-1", "ev-1", file);
      expect(addEvidence).not.toHaveBeenCalled();
      expect(deleteEvidence).not.toHaveBeenCalled();
      expect(screen.getByText("proof.pdf")).toBeInTheDocument();
      expect(screen.getByText("Lỗi tải lên minh chứng mới.")).toBeInTheDocument();
    });
  });
});

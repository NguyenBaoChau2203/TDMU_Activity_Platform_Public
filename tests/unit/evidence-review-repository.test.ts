import { describe, expect, it, vi } from "vitest";
import {
  getReviewerEvidenceSignedUrl,
  listEvidenceForReview,
  reviewerEvidenceFromRow,
  updateEvidenceReview,
  type ReviewerEvidenceRow,
} from "@/lib/server/evidence-review-repository";

type QueuedResult = { data: unknown; error: unknown };

function createMockClient(options: {
  terminals?: QueuedResult[];
  signedUrl?: QueuedResult;
}) {
  const queue = [...(options.terminals ?? [])];
  const shift = () => queue.shift() ?? { data: null, error: null };

  function makeBuilder() {
    const builder: Record<string, unknown> = {};
    const chain = () => builder;

    builder.select = vi.fn(chain);
    builder.update = vi.fn(chain);
    builder.upsert = vi.fn(async () => shift());
    builder.eq = vi.fn(chain);
    builder.order = vi.fn(chain);
    builder.maybeSingle = vi.fn(async () => shift());
    builder.then = (resolve: (value: QueuedResult) => unknown) =>
      Promise.resolve(shift()).then(resolve);

    return builder;
  }

  const createSignedUrl = vi.fn(
    async () =>
      options.signedUrl ?? {
        data: { signedUrl: "https://signed.example/review" },
        error: null,
      },
  );

  const from = vi.fn(() => makeBuilder());
  const storage = { from: vi.fn(() => ({ createSignedUrl })) };

  return { client: { from, storage } as never, from, createSignedUrl };
}

const reviewRow: ReviewerEvidenceRow = {
  id: "ev-1",
  user_id: "student-1",
  activity_id: "activity-1",
  storage_path: "evidence/student-1/activity-1/proof.png",
  file_name: "proof.png",
  mime_type: "image/png",
  size_bytes: 2048,
  created_at: "2026-06-08T00:00:00.000Z",
  review_status: "pending",
  reviewed_at: null,
  activity: {
    id: "activity-1",
    slug: "ngay-hoi",
    title: "Ngay hoi sinh vien",
    organization: { name: "Doan truong" },
  },
  student: {
    email: "2250001@student.tdmu.edu.vn",
    display_name: "Student Demo",
  },
  review_note: [{ review_note_internal: "Can doi chieu danh sach khoa" }],
};

describe("evidence review repository", () => {
  it("maps reviewer rows with internal note for reviewer UI only", () => {
    expect(reviewerEvidenceFromRow(reviewRow)).toMatchObject({
      id: "ev-1",
      activityTitle: "Ngay hoi sinh vien",
      organizationName: "Doan truong",
      studentEmail: "2250001@student.tdmu.edu.vn",
      reviewStatus: "pending",
      reviewNoteInternal: "Can doi chieu danh sach khoa",
    });
  });

  it("lists scoped review evidence and applies a local keyword filter", async () => {
    const { client } = createMockClient({
      terminals: [{ data: [reviewRow], error: null }],
    });

    await expect(
      listEvidenceForReview(client, { status: "pending", query: "2250001" }),
    ).resolves.toHaveLength(1);
    await expect(
      listEvidenceForReview(client, { query: "khong-khop" }),
    ).resolves.toHaveLength(0);
  });

  it("creates reviewer signed URLs through the private evidence bucket", async () => {
    const { client, createSignedUrl } = createMockClient({
      terminals: [
        {
          data: {
            id: "ev-1",
            storage_path: "evidence/student-1/activity-1/proof.png",
            file_name: "proof.png",
          },
          error: null,
        },
      ],
    });

    const result = await getReviewerEvidenceSignedUrl(client, "ev-1");

    expect(result.fileName).toBe("proof.png");
    expect(createSignedUrl).toHaveBeenCalledWith(
      "evidence/student-1/activity-1/proof.png",
      300,
    );
  });

  it("updates review metadata and upserts internal note without client-supplied reviewer id", async () => {
    const updatedRow = {
      ...reviewRow,
      review_status: "accepted" as const,
      reviewed_at: "2026-06-08T01:00:00.000Z",
      review_note: [{ review_note_internal: "Hop le de doi chieu" }],
    };
    const { client, from } = createMockClient({
      terminals: [
        { data: null, error: null }, // update review metadata
        { data: null, error: null }, // upsert internal note
        { data: updatedRow, error: null }, // read back updated row
      ],
    });

    const evidence = await updateEvidenceReview(client, {
      evidenceId: "ev-1",
      status: "accepted",
      reviewNoteInternal: "Hop le de doi chieu",
    });

    expect(evidence.reviewStatus).toBe("accepted");
    const noteBuilder = from.mock.results[1]?.value as {
      upsert: ReturnType<typeof vi.fn>;
    };

    expect(noteBuilder.upsert).toHaveBeenCalledWith(
      {
        evidence_id: "ev-1",
        review_note_internal: "Hop le de doi chieu",
      },
      { onConflict: "evidence_id" },
    );
  });
});

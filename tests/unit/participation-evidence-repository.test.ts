import { describe, expect, it, vi } from "vitest";
import {
  addEvidence,
  deleteEvidence,
  evidenceFromRow,
  getEvidenceSignedUrl,
  listEvidenceForActivity,
  ParticipationEvidenceRepositoryError,
  replaceEvidence,
} from "@/lib/server/participation-evidence-repository";

type QueuedResult = { data: unknown; error: unknown };

function createMockClient(options: {
  terminals?: QueuedResult[];
  storage?: Partial<{
    upload: QueuedResult;
    remove: QueuedResult;
    createSignedUrl: QueuedResult;
  }>;
}) {
  const queue = [...(options.terminals ?? [])];
  const shift = () => queue.shift() ?? { data: null, error: null };
  const inserts: unknown[] = [];
  const updates: unknown[] = [];

  function makeBuilder() {
    const builder: Record<string, unknown> = {};
    const chain = () => builder;

    builder.select = vi.fn(chain);
    builder.insert = vi.fn((value: unknown) => {
      inserts.push(value);
      return builder;
    });
    builder.update = vi.fn((value: unknown) => {
      updates.push(value);
      return builder;
    });
    builder.delete = vi.fn(chain);
    builder.eq = vi.fn(chain);
    builder.order = vi.fn(async () => shift());
    builder.maybeSingle = vi.fn(async () => shift());
    // Supabase query builders are thenable: awaiting a chain that ends at
    // .eq() (e.g. delete or aggregate selects) resolves the queued result.
    builder.then = (resolve: (value: QueuedResult) => unknown) =>
      Promise.resolve(shift()).then(resolve);

    return builder;
  }

  const upload = vi.fn(async () => options.storage?.upload ?? { data: { path: "ok" }, error: null });
  const remove = vi.fn(async () => options.storage?.remove ?? { data: [{}], error: null });
  const createSignedUrl = vi.fn(
    async () =>
      options.storage?.createSignedUrl ?? {
        data: { signedUrl: "https://signed.example/evidence?token=abc" },
        error: null,
      },
  );

  const storageBucket = { upload, remove, createSignedUrl };

  const from = vi.fn(() => makeBuilder());
  const storage = { from: vi.fn(() => storageBucket) };

  return { client: { from, storage } as never, from, upload, remove, createSignedUrl, inserts, updates };
}

const publishedActivity = { data: { id: "activity-1", status: "published" }, error: null };

describe("participation evidence repository", () => {
  it("maps a row to the evidence contract", () => {
    expect(
      evidenceFromRow({
        id: "ev-1",
        user_id: "user-1",
        activity_id: "activity-1",
        storage_path: "evidence/user-1/activity-1/uuid-proof.png",
        file_name: "proof.png",
        mime_type: "image/png",
        size_bytes: 1024,
        created_at: "2026-06-07T00:00:00.000Z",
      }),
    ).toEqual({
      id: "ev-1",
      userId: "user-1",
      activityId: "activity-1",
      storagePath: "evidence/user-1/activity-1/uuid-proof.png",
      fileName: "proof.png",
      mimeType: "image/png",
      sizeBytes: 1024,
      createdAt: "2026-06-07T00:00:00.000Z",
      reviewStatus: "pending",
    });
  });

  it("lists only the supplied user's evidence", async () => {
    const { client } = createMockClient({
      terminals: [
        {
          data: [
            {
              id: "ev-1",
              user_id: "user-1",
              activity_id: "activity-1",
              storage_path: "evidence/user-1/activity-1/uuid-proof.png",
              file_name: "proof.png",
              mime_type: "image/png",
              size_bytes: 1024,
              created_at: "2026-06-07T00:00:00.000Z",
            },
          ],
          error: null,
        },
      ],
    });

    const evidence = await listEvidenceForActivity(client, "user-1", "activity-1");

    expect(evidence).toHaveLength(1);
    expect(evidence[0].userId).toBe("user-1");
  });

  it("uploads to storage then inserts metadata for a published activity", async () => {
    const { client, upload, from } = createMockClient({
      terminals: [
        publishedActivity, // assertActivityPublished
        { data: [], error: null }, // listEvidenceRowsForActivity (existing)
        { data: [], error: null }, // getUserTotalEvidenceBytes
        {
          data: {
            id: "ev-1",
            user_id: "user-1",
            activity_id: "activity-1",
            storage_path: "evidence/user-1/activity-1/uuid-proof.png",
            file_name: "proof.png",
            mime_type: "image/png",
            size_bytes: 1024,
            created_at: "2026-06-07T00:00:00.000Z",
          },
          error: null,
        },
      ],
    });

    const evidence = await addEvidence(client, "user-1", "activity-1", {
      fileName: "proof.png",
      mimeType: "image/png",
      sizeBytes: 1024,
      body: new Uint8Array([1, 2, 3]),
    });

    expect(upload).toHaveBeenCalledTimes(1);
    expect(evidence.userId).toBe("user-1");
    expect(from).toHaveBeenCalledWith("participation_evidence");
  });

  it("rejects upload when activity is not published", async () => {
    const { client, upload } = createMockClient({
      terminals: [{ data: null, error: null }],
    });

    await expect(
      addEvidence(client, "user-1", "activity-1", {
        fileName: "proof.png",
        mimeType: "image/png",
        sizeBytes: 1024,
        body: new Uint8Array([1]),
      }),
    ).rejects.toBeInstanceOf(ParticipationEvidenceRepositoryError);

    expect(upload).not.toHaveBeenCalled();
  });

  it("rejects an invalid MIME type before uploading", async () => {
    const { client, upload } = createMockClient({
      terminals: [publishedActivity, { data: [], error: null }, { data: [], error: null }],
    });

    await expect(
      addEvidence(client, "user-1", "activity-1", {
        fileName: "clip.mp4",
        mimeType: "video/mp4",
        sizeBytes: 1024,
        body: new Uint8Array([1]),
      }),
    ).rejects.toThrow(/video/);

    expect(upload).not.toHaveBeenCalled();
  });

  it("returns a short-lived signed url for the owner", async () => {
    const { client, createSignedUrl } = createMockClient({
      terminals: [
        {
          data: {
            id: "ev-1",
            user_id: "user-1",
            activity_id: "activity-1",
            storage_path: "evidence/user-1/activity-1/uuid-proof.png",
            file_name: "proof.png",
            mime_type: "image/png",
            size_bytes: 1024,
            created_at: "2026-06-07T00:00:00.000Z",
          },
          error: null,
        },
      ],
    });

    const result = await getEvidenceSignedUrl(client, "user-1", "ev-1");

    expect(result.url).toContain("https://");
    expect(createSignedUrl).toHaveBeenCalledWith(
      "evidence/user-1/activity-1/uuid-proof.png",
      300,
    );
  });

  it("rejects a signed url request when the row is not owned", async () => {
    const { client, createSignedUrl } = createMockClient({
      terminals: [{ data: null, error: null }],
    });

    await expect(getEvidenceSignedUrl(client, "user-1", "ev-1")).rejects.toBeInstanceOf(
      ParticipationEvidenceRepositoryError,
    );

    expect(createSignedUrl).not.toHaveBeenCalled();
  });

  it("removes the storage object before deleting metadata", async () => {
    const calls: string[] = [];
    const { client, remove } = createMockClient({
      terminals: [
        {
          data: {
            id: "ev-1",
            user_id: "user-1",
            activity_id: "activity-1",
            storage_path: "evidence/user-1/activity-1/uuid-proof.png",
            file_name: "proof.png",
            mime_type: "image/png",
            size_bytes: 1024,
            created_at: "2026-06-07T00:00:00.000Z",
          },
          error: null,
        }, // getEvidenceRowOwnedBy
        { data: null, error: null }, // delete terminal (via eq chain order? -> resolved by delete)
      ],
    });

    remove.mockImplementation(async () => {
      calls.push("remove");
      return { data: [{}], error: null };
    });

    await deleteEvidence(client, "user-1", "ev-1");

    expect(calls[0]).toBe("remove");
  });

  it("reports a clear error when storage removal fails", async () => {
    const { client } = createMockClient({
      terminals: [
        {
          data: {
            id: "ev-1",
            user_id: "user-1",
            activity_id: "activity-1",
            storage_path: "evidence/user-1/activity-1/uuid-proof.png",
            file_name: "proof.png",
            mime_type: "image/png",
            size_bytes: 1024,
            created_at: "2026-06-07T00:00:00.000Z",
          },
          error: null,
        },
      ],
      storage: { remove: { data: null, error: { message: "storage offline" } } },
    });

    await expect(deleteEvidence(client, "user-1", "ev-1")).rejects.toBeInstanceOf(
      ParticipationEvidenceRepositoryError,
    );
  });

  it("replaces evidence in place so the one-file per activity rule is not violated", async () => {
    const existingRow = {
      id: "ev-1",
      user_id: "user-1",
      activity_id: "activity-1",
      storage_path: "evidence/user-1/activity-1/old-proof.pdf",
      file_name: "old-proof.pdf",
      mime_type: "application/pdf",
      size_bytes: 2048,
      created_at: "2026-06-07T00:00:00.000Z",
      review_status: "accepted",
      reviewed_at: "2026-06-08T00:00:00.000Z",
    };
    const { client, upload, remove, inserts, updates } = createMockClient({
      terminals: [
        publishedActivity, // assertActivityPublished
        { data: existingRow, error: null }, // getEvidenceRowOwnedBy
        { data: [existingRow], error: null }, // listEvidenceRowsForActivity
        { data: [{ size_bytes: existingRow.size_bytes }], error: null }, // total bytes
        {
          data: {
            ...existingRow,
            storage_path: "evidence/user-1/activity-1/new-proof.png",
            file_name: "new-proof.png",
            mime_type: "image/png",
            size_bytes: 1024,
            review_status: "pending",
            reviewed_at: null,
          },
          error: null,
        },
      ],
    });

    const evidence = await replaceEvidence(client, "user-1", "activity-1", "ev-1", {
      fileName: "new-proof.png",
      mimeType: "image/png",
      sizeBytes: 1024,
      body: new Uint8Array([1, 2, 3]),
    });

    expect(upload).toHaveBeenCalledTimes(1);
    expect(inserts).toHaveLength(0);
    expect(updates).toHaveLength(1);
    expect(Object.keys(updates[0] as Record<string, unknown>).sort()).toEqual([
      "file_name",
      "mime_type",
      "size_bytes",
      "storage_path",
    ]);
    expect(updates[0]).toMatchObject({
      file_name: "new-proof.png",
      mime_type: "image/png",
      size_bytes: 1024,
    });
    expect(updates[0]).not.toHaveProperty("review_status");
    expect(updates[0]).not.toHaveProperty("reviewed_at");
    expect(evidence.id).toBe("ev-1");
    expect(evidence.reviewStatus).toBe("pending");
    expect(evidence.reviewedAt).toBeUndefined();
    expect(remove).toHaveBeenCalledWith([existingRow.storage_path]);
  });

  it("rolls back the newly uploaded object when in-place evidence replacement metadata update fails", async () => {
    const existingRow = {
      id: "ev-1",
      user_id: "user-1",
      activity_id: "activity-1",
      storage_path: "evidence/user-1/activity-1/old-proof.pdf",
      file_name: "old-proof.pdf",
      mime_type: "application/pdf",
      size_bytes: 2048,
      created_at: "2026-06-07T00:00:00.000Z",
      review_status: "pending",
      reviewed_at: null,
    };
    const { client, remove, updates } = createMockClient({
      terminals: [
        publishedActivity,
        { data: existingRow, error: null },
        { data: [existingRow], error: null },
        { data: [{ size_bytes: existingRow.size_bytes }], error: null },
        { data: null, error: { message: "duplicate key value violates unique constraint" } },
      ],
    });

    await expect(
      replaceEvidence(client, "user-1", "activity-1", "ev-1", {
        fileName: "new-proof.png",
        mimeType: "image/png",
        sizeBytes: 1024,
        body: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toBeInstanceOf(ParticipationEvidenceRepositoryError);

    expect(updates).toHaveLength(1);
    expect(remove).toHaveBeenCalledWith([
      expect.stringContaining("evidence/user-1/activity-1/"),
    ]);
  });
});

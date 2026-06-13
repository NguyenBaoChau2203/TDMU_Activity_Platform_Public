import { describe, expect, it, vi } from "vitest";
import {
  cancelRegistration,
  isRegistrationOpen,
  listRegistrationsForUser,
  markAttended,
  registerForActivity,
  registrationFromRow,
  registrationInsertForUser,
} from "@/lib/server/registration-repository";
import type { Activity } from "@/lib/types";

const baseActivity: Activity = {
  id: "activity-1",
  slug: "act-1",
  title: "Hoat dong",
  description: "Mo ta",
  organizationId: "org-1",
  categoryId: "cat-1",
  tagIds: [],
  startTime: "2026-07-01T01:00:00.000Z",
  mode: "offline",
  status: "published",
};

describe("registration repository", () => {
  it("builds inserts from the server-authenticated user only", () => {
    const insert = registrationInsertForUser("server-user-id", "activity-1");

    expect(insert).toEqual({ user_id: "server-user-id", activity_id: "activity-1" });
    expect(insert).not.toHaveProperty("status");
    expect(insert).not.toHaveProperty("cancelled_at");
    expect(insert).not.toHaveProperty("attended_at");
  });

  it("maps a row to the local registration contract", () => {
    expect(
      registrationFromRow({
        id: "reg-1",
        user_id: "user-1",
        activity_id: "activity-1",
        status: "registered",
        registered_at: "2026-06-07T00:00:00.000Z",
        cancelled_at: null,
        attended_at: null,
      }),
    ).toEqual({
      id: "reg-1",
      userId: "user-1",
      activityId: "activity-1",
      status: "registered",
      registeredAt: "2026-06-07T00:00:00.000Z",
      cancelledAt: undefined,
      attendedAt: undefined,
    });
  });

  it("treats published activities with future or no deadline as open", () => {
    const now = new Date("2026-06-07T00:00:00.000Z");

    expect(isRegistrationOpen(baseActivity, now)).toBe(true);
    expect(
      isRegistrationOpen({ ...baseActivity, registrationDeadline: "2026-06-08T00:00:00.000Z" }, now),
    ).toBe(true);
  });

  it("closes registration when deadline passed or activity not published", () => {
    const now = new Date("2026-06-07T00:00:00.000Z");

    expect(
      isRegistrationOpen({ ...baseActivity, registrationDeadline: "2026-06-06T00:00:00.000Z" }, now),
    ).toBe(false);
    expect(isRegistrationOpen({ ...baseActivity, status: "draft" }, now)).toBe(false);
  });
});

type QueuedResult = { data: unknown; error: unknown };

function createMockClient(resultsByTerminal: QueuedResult[]) {
  const queue = [...resultsByTerminal];
  const calls: { table: string }[] = [];

  const shift = () => queue.shift() ?? { data: null, error: null };

  function makeBuilder() {
    const builder: Record<string, unknown> = {};
    const chain = () => builder;

    builder.select = vi.fn(chain);
    builder.insert = vi.fn(chain);
    builder.update = vi.fn(chain);
    builder.eq = vi.fn(chain);
    builder.in = vi.fn(chain);
    builder.maybeSingle = vi.fn(async () => shift());
    builder.order = vi.fn(async () => shift());

    return builder;
  }

  const from = vi.fn((table: string) => {
    calls.push({ table });
    return makeBuilder();
  });

  return { client: { from } as never, from, calls };
}

describe("registration repository mutations use server-authenticated user only", () => {
  it("registers a new row when activity is published and open", async () => {
    const { client } = createMockClient([
      {
        data: {
          id: baseActivity.id,
          slug: baseActivity.slug,
          title: baseActivity.title,
          summary: null,
          description: baseActivity.description,
          organization_id: baseActivity.organizationId,
          category_id: baseActivity.categoryId,
          faculty_id: null,
          start_time: baseActivity.startTime,
          end_time: null,
          registration_deadline: null,
          location: null,
          mode: "offline",
          registration_url: null,
          source_url: null,
          source_type: "manual",
          poster_url: null,
          status: "published",
        },
        error: null,
      },
      { data: null, error: null },
      {
        data: {
          id: "reg-1",
          user_id: "user-1",
          activity_id: baseActivity.id,
          status: "registered",
          registered_at: "2026-06-07T00:00:00.000Z",
          cancelled_at: null,
          attended_at: null,
        },
        error: null,
      },
    ]);

    const registration = await registerForActivity(client, "user-1", baseActivity.id);

    expect(registration.status).toBe("registered");
    expect(registration.userId).toBe("user-1");
  });

  it("cancel sets status cancelled with a timestamp and does not delete", async () => {
    const { client, from } = createMockClient([
      {
        data: {
          id: "reg-1",
          user_id: "user-1",
          activity_id: baseActivity.id,
          status: "cancelled",
          registered_at: "2026-06-07T00:00:00.000Z",
          cancelled_at: "2026-06-07T01:00:00.000Z",
          attended_at: null,
        },
        error: null,
      },
    ]);

    const registration = await cancelRegistration(client, "user-1", baseActivity.id);

    expect(registration.status).toBe("cancelled");
    expect(registration.cancelledAt).toBeTruthy();
    expect(from).toHaveBeenCalledWith("registrations");
  });

  it("mark attended sets status attended with a timestamp", async () => {
    const { client } = createMockClient([
      {
        data: {
          id: "reg-1",
          user_id: "user-1",
          activity_id: baseActivity.id,
          status: "attended",
          registered_at: "2026-06-07T00:00:00.000Z",
          cancelled_at: null,
          attended_at: "2026-06-07T02:00:00.000Z",
        },
        error: null,
      },
    ]);

    const registration = await markAttended(client, "user-1", baseActivity.id);

    expect(registration.status).toBe("attended");
    expect(registration.attendedAt).toBeTruthy();
  });

  it("lists only the supplied user registrations ordered by registered_at desc", async () => {
    const { client } = createMockClient([
      {
        data: [
          {
            id: "reg-1",
            user_id: "user-1",
            activity_id: baseActivity.id,
            status: "registered",
            registered_at: "2026-06-07T00:00:00.000Z",
            cancelled_at: null,
            attended_at: null,
          },
        ],
        error: null,
      },
    ]);

    const registrations = await listRegistrationsForUser(client, "user-1");

    expect(registrations).toHaveLength(1);
    expect(registrations[0].userId).toBe("user-1");
  });
});


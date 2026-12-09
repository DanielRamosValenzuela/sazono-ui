import { beforeEach, describe, expect, it, vi } from "vitest";
import { enterViewAsTab, stubLocation } from "@/test/view-as-tab";

async function loadClient() {
  vi.resetModules();
  const { createQueryClient } = await import("./create-query-client");

  return createQueryClient();
}

function runMutation(
  client: Awaited<ReturnType<typeof loadClient>>,
  mutationFn: () => Promise<string>
) {
  return client
    .getMutationCache()
    .build(client, { mutationFn })
    .execute(undefined);
}

describe("query client mutation guard", () => {
  beforeEach(() => {
    stubLocation("");
  });

  it("stops every mutation in a view-as tab before its mutationFn runs", async () => {
    enterViewAsTab();
    const client = await loadClient();
    const mutationFn = vi.fn(async () => "done");

    await expect(runMutation(client, mutationFn)).rejects.toMatchObject({
      status: 403,
      code: "IMPERSONATION_READ_ONLY",
    });
    expect(mutationFn).not.toHaveBeenCalled();
  });

  it("does not run the mutation's own optimistic onMutate either", async () => {
    enterViewAsTab();
    const client = await loadClient();
    const onMutate = vi.fn();

    await expect(
      client
        .getMutationCache()
        .build(client, { mutationFn: async () => "done", onMutate })
        .execute(undefined)
    ).rejects.toMatchObject({ code: "IMPERSONATION_READ_ONLY" });
    expect(onMutate).not.toHaveBeenCalled();
  });

  it("runs mutations normally outside view-as", async () => {
    const client = await loadClient();
    const mutationFn = vi.fn(async () => "done");

    await expect(runMutation(client, mutationFn)).resolves.toBe("done");
    expect(mutationFn).toHaveBeenCalledTimes(1);
  });

  it("does not refetch the profile when the guard rejects", async () => {
    enterViewAsTab();
    const client = await loadClient();
    const invalidate = vi.spyOn(client, "invalidateQueries");

    await runMutation(client, async () => "done").catch(() => undefined);

    expect(invalidate).not.toHaveBeenCalled();
  });
});

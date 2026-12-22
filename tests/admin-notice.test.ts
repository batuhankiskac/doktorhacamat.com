import { expect, it, vi } from "vitest";

const notify = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => notify,
}));

import { useNotifiedAction as notifiedAction } from "@/components/admin/AdminNotice";

it("BH-25: a failed request clears the message of the previous article", async () => {
  const action = notifiedAction(() => Promise.reject(new Error("offline")));
  await expect(action({}, new FormData())).rejects.toThrow("offline");
  expect(notify).toHaveBeenLastCalledWith("");
});

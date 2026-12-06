import { describe, expect, it } from "vitest";
import { getDefaultPriorityKey } from "../CreateTicketScreen";

describe("getDefaultPriorityKey", () => {
  it("uses the configured medium priority when available", () => {
    expect(
      getDefaultPriorityKey([{ key: "P1" }, { key: "MeDiUm" }]),
    ).toBe("MeDiUm");
  });

  it("uses the first configured priority when there is no medium priority", () => {
    expect(getDefaultPriorityKey([{ key: "P1" }, { key: "P2" }])).toBe("P1");
    expect(getDefaultPriorityKey([])).toBe("");
  });
});

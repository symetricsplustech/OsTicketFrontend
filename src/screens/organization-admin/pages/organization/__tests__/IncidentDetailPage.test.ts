import { describe, expect, it } from "vitest";
import { canResolveIncidentStatus } from "../IncidentDetailPage";

describe("canResolveIncidentStatus", () => {
  it("allows resolving new and active tickets", () => {
    expect(canResolveIncidentStatus("new")).toBe(true);
    expect(canResolveIncidentStatus("assigned")).toBe(true);
    expect(canResolveIncidentStatus("in-progress")).toBe(true);
  });

  it("does not allow resolving terminal tickets", () => {
    expect(canResolveIncidentStatus("resolved")).toBe(false);
    expect(canResolveIncidentStatus("closed")).toBe(false);
    expect(canResolveIncidentStatus(undefined)).toBe(false);
  });
});

import { describe, expect, it, vi } from "vitest";
import { applyBrandColor } from "../theme";

describe("applyBrandColor", () => {
  it("applies a generated palette and removes it during cleanup", () => {
    const setProperty = vi.fn();
    const removeProperty = vi.fn();
    const cleanup = applyBrandColor("#1D4ED8", {
      setProperty,
      removeProperty,
    });

    expect(setProperty).toHaveBeenCalledWith(
      "--brand-600",
      "29 78 216",
    );
    cleanup();
    expect(removeProperty).toHaveBeenCalledWith("--brand-600");
    expect(removeProperty).toHaveBeenCalledTimes(10);
  });

  it("ignores invalid color values", () => {
    const setProperty = vi.fn();
    const removeProperty = vi.fn();
    const cleanup = applyBrandColor("blue", { setProperty, removeProperty });

    cleanup();
    expect(setProperty).not.toHaveBeenCalled();
    expect(removeProperty).not.toHaveBeenCalled();
  });
});

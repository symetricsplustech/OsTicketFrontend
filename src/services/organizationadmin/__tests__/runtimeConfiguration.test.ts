import { describe, expect, it } from "vitest";
import {
  isNavigationEntryEnabled,
  parseOrganizationRuntimeConfiguration,
} from "../runtimeConfiguration";

describe("organization runtime configuration", () => {
  it("parses supported UI overrides and ignores invalid values", () => {
    const configuration = parseOrganizationRuntimeConfiguration({
      branding: { workspaceName: "  Ops  ", invalid: true },
      features: { dashboard: false, "bad value": "false" },
      navigation: {
        items: {
          incidents: {
            label: "  Work Queue  ",
            hidden: false,
            enabled: true,
            order: 4,
            icon: "activity",
          },
        },
      },
    });

    expect(configuration.branding?.workspaceName).toBe("Ops");
    expect(configuration.features).toEqual({ dashboard: false });
    expect(configuration.navigation?.items?.incidents).toEqual({
      label: "Work Queue",
      hidden: false,
      enabled: true,
      order: 4,
      icon: "activity",
    });
    expect(isNavigationEntryEnabled(configuration, "dashboard", "sections"))
      .toBe(false);
    expect(isNavigationEntryEnabled(configuration, "incidents", "items"))
      .toBe(true);
  });

  it("does not interpret malformed configuration as feature restrictions", () => {
    const configuration = parseOrganizationRuntimeConfiguration({
      features: ["disabled"],
      navigation: "invalid",
    });

    expect(configuration).toEqual({});
    expect(isNavigationEntryEnabled(configuration, "incidents", "items"))
      .toBe(true);
  });
});

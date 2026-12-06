import { describe, expect, it } from "vitest";
import { orgSettingsConfigs } from "../orgSettings";
import { helpSupportConfigs } from "../helpSupport";

describe("organization settings API contracts", () => {
  it("uses locale fields and converts the supported-locale form value", () => {
    const config = orgSettingsConfigs.find(
      (entry) => entry.title === "Locale and Language",
    );

    expect(
      config?.create?.buildBody?.({
        defaultLocale: "en-US",
        supportedLocales: "en-US, fr-FR",
        dateFormat: "YYYY-MM-DD",
      }),
    ).toEqual({
      defaultLocale: "en-US",
      supportedLocales: ["en-US", "fr-FR"],
      dateFormat: "YYYY-MM-DD",
      timeFormat: undefined,
      numberFormat: undefined,
    });
  });

  it("reads business hours from schedule and submits the expected envelope", () => {
    const config = orgSettingsConfigs.find(
      (entry) => entry.title === "Working Days and Hours",
    );
    if (!config || config.source.kind !== "api") {
      throw new Error("Working-hours resource config is missing.");
    }

    expect(
      config.source.extractRows({
        data: {
          schedule: {
            monday: { enabled: true, start: "09:00", end: "17:00" },
          },
        },
      }),
    ).toEqual([
      {
        day: "monday",
        start: "09:00",
        end: "17:00",
        isWorking: true,
      },
    ]);

    expect(
      config.create?.buildBody?.({
        timezone: "UTC",
        schedule: '{"monday":{"enabled":true,"start":"09:00","end":"17:00"}}',
      }),
    ).toEqual({
      timezone: "UTC",
      schedule: {
        monday: { enabled: true, start: "09:00", end: "17:00" },
      },
    });
    expect(() =>
      config.create?.buildBody?.({ schedule: "not-json" }),
    ).toThrow("Business-hours schedule must be valid JSON.");
  });

  it("loads the support contact view from organization and branding APIs", () => {
    const config = helpSupportConfigs.find(
      (entry) => entry.title === "Contact Platform Support",
    );
    if (!config || config.source.kind !== "api") {
      throw new Error("Support contact resource must use live API data.");
    }

    expect(
      config.source.extractRows?.({
        data: [
          { field: "Organization", value: "Example Org" },
          { field: "Contact email", value: "support@example.com" },
        ],
      }),
    ).toEqual([
      { field: "Organization", value: "Example Org" },
      { field: "Contact email", value: "support@example.com" },
    ]);
  });

  it("uses the platform health API and omits settings without a backend contract", () => {
    const statusConfig = helpSupportConfigs.find(
      (entry) => entry.title === "Service Status",
    );
    expect(statusConfig?.source.kind).toBe("api");

    const unsupportedSettings = [
      "Default Assignment Group",
      "Default Ticket Priorities",
      "Default Ticket Categories",
      "Default Ticket Numbering Preferences",
      "User Invitation Settings",
      "Employee Center Settings",
    ];
    expect(
      orgSettingsConfigs.some((entry) =>
        unsupportedSettings.includes(entry.title),
      ),
    ).toBe(false);
  });
});

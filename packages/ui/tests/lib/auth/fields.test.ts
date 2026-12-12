import { describe, expect, it } from "vite-plus/test";

import {
  type DateAuthField,
  dateFieldRange,
  emptyFieldValue,
  fromFieldValue,
  toFieldValue,
} from "@/registry/ui-sdk/lib/auth/fields";

const birthday: DateAuthField = { name: "birthday", label: "Birthday", type: "date" };
const today = new Date(2026, 5, 1);

describe("dateFieldRange", () => {
  it("runs from 100 years back to 10 ahead", () => {
    expect(dateFieldRange(birthday, undefined, today)).toEqual({
      min: "1926-01-01",
      max: "2036-12-31",
    });
    expect(dateFieldRange(birthday, "1990-06-15", today)).toEqual({
      min: "1926-01-01",
      max: "2036-12-31",
    });
  });

  it("widens to take in a date outside it", () => {
    expect(dateFieldRange(birthday, "1815-12-10", today)).toEqual({
      min: "1815-01-01",
      max: "2036-12-31",
    });
    expect(dateFieldRange(birthday, "2071-03-04", today)).toEqual({
      min: "1926-01-01",
      max: "2071-12-31",
    });
  });

  it("lets the field's own min and max win", () => {
    const field = { ...birthday, min: "1990-01-01", max: "2010-12-31" };
    expect(dateFieldRange(field, "1815-12-10", today)).toEqual({
      min: "1990-01-01",
      max: "2010-12-31",
    });
    expect(dateFieldRange({ ...birthday, max: "2026-06-01" }, "1815-12-10", today)).toEqual({
      min: "1815-01-01",
      max: "2026-06-01",
    });
  });
});

describe("date field values", () => {
  it("starts empty", () => {
    expect(emptyFieldValue(birthday)).toBeUndefined();
    expect(toFieldValue(birthday, null)).toBeUndefined();
  });

  it("reads a stored Date or ISO string as its UTC day", () => {
    expect(toFieldValue(birthday, new Date("1815-12-10T00:00:00.000Z"))).toBe("1815-12-10");
    expect(toFieldValue(birthday, "1815-12-10T00:00:00.000Z")).toBe("1815-12-10");
    expect(toFieldValue(birthday, "1815-12-10")).toBe("1815-12-10");
    expect(toFieldValue(birthday, "not a date")).toBeUndefined();
  });

  it("sends a Date at midnight UTC, and nothing when it's blank", () => {
    expect(fromFieldValue(birthday, "1815-12-10")).toEqual(new Date("1815-12-10T00:00:00.000Z"));
    expect(fromFieldValue(birthday, undefined)).toBeUndefined();
  });
});

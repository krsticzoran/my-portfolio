import { describe, expect, it } from "vitest";

import { isSlug } from "./slug";

describe("isSlug", () => {
  it.each(["learn-plus-strapi-to-payload", "abc", "a1-b2", "2026", "a".repeat(96)])(
    "accepts %s",
    (value) => {
      expect(isSlug(value)).toBe(true);
    }
  );

  it.each([
    ['x" || _type == "project', "an injection attempt"],
    ["Learn-Plus", "uppercase letters"],
    ["a--b", "a double dash"],
    ["-a", "a leading dash"],
    ["a-", "a trailing dash"],
    ["a/b", "a slash"],
    ["a b", "a space"],
    ["čćž", "letters outside a-z"],
    ["", "an empty string"],
    ["a".repeat(97), "more than 96 characters"],
  ])("rejects %j (%s)", (value) => {
    expect(isSlug(value)).toBe(false);
  });
});

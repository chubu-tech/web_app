import { describe, expect, it } from "vitest";

import { config } from "./proxy";

/**
 * Next compiles `matcher` with path-to-regexp, which passes a parenthesised group through as
 * a regular expression — so anchoring the same string is a faithful stand-in.
 */
const runsOn = (path: string) => new RegExp(`^${config.matcher[0]}$`).test(path);

describe("proxy matcher", () => {
  it("leaves /captcha alone: the app's WebView must get a page with no cookies", () => {
    expect(runsOn("/captcha")).toBe(false);
  });

  it("still refreshes the session everywhere else", () => {
    expect(runsOn("/discover")).toBe(true);
    expect(runsOn("/sign-in")).toBe(true);
    expect(runsOn("/reset-password")).toBe(true);
    expect(runsOn("/business/staff")).toBe(true);
  });
});

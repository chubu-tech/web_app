import { describe, expect, it } from "vitest";
import { nameError } from "./credentials";

describe("nameError", () => {
  it("wants something that is not whitespace", () => {
    expect(nameError("")).toBe("Enter your name.");
    expect(nameError("   ")).toBe("Enter your name.");
    expect(nameError("Sonam")).toBeNull();
  });
});

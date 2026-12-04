import { describe, it, expect } from "vitest";
import { CreateComment } from "../src/schemas/comment";

describe("CreateComment", () => {
  it("trims the content", () => {
    expect(CreateComment.parse({ content: "  Hi there  " })).toEqual({ content: "Hi there" });
  });

  it("accepts exactly 500 characters", () => {
    expect(CreateComment.safeParse({ content: "x".repeat(500) }).success).toBe(true);
  });

  it.each([
    {},
    { content: "" },
    { content: "   " },
    { content: "x".repeat(501) },
    { content: 42 },
    { content: "Hi", studentId: "someone-else" },
    { content: "Hi", postId: "another-post" },
  ])("rejects %j", (input) => {
    expect(CreateComment.safeParse(input).success).toBe(false);
  });

  it("says why an empty comment is rejected", () => {
    const result = CreateComment.safeParse({ content: "   " });
    expect(result.success || result.error.issues[0]?.message).toBe("Comment can't be empty.");
  });
});

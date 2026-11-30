import { describe, expect, it } from "vitest";
import { buildPrompt, parseReply } from "./prompt";

describe("parseReply", () => {
  it("reads plain JSON", () => {
    expect(parseReply('{"title":"Beta!","body":"Start DSA now."}')).toEqual({
      title: "Beta!",
      body: "Start DSA now.",
    });
  });

  it("reads JSON inside code fences or extra text", () => {
    expect(parseReply('Sure!\n```json\n{"title":"Go","body":"Start now."}\n```')).toEqual({
      title: "Go",
      body: "Start now.",
    });
  });

  it("accepts a trailing comma (a real Gemini reply)", () => {
    const reply = `{
  "title": "Mayank! Wifi ka switch haath mein hai!",
  "body": "Sharma ji ka beta graph mein PhD kar liya aur tumhara DSA task 3 baar skip hua! Arey rulaoge kya? App khol aur abhi shuru ho ja!",
}`;
    expect(parseReply(reply)).toEqual({
      title: "Mayank! Wifi ka switch haath mein hai!",
      body: "Sharma ji ka beta graph mein PhD kar liya aur tumhara DSA task 3 baar skip hua! Arey rulaoge kya? App khol aur abhi shuru ho ja!",
    });
  });

  it("picks the fields out of otherwise broken JSON", () => {
    const reply = '{"title": "Uth jao!", "body": "DSA abhi shuru karo. Chalo!" extra junk}';
    expect(parseReply(reply)).toEqual({ title: "Uth jao!", body: "DSA abhi shuru karo. Chalo!" });
  });

  it("rejects missing fields, overlong text and Devanagari", () => {
    expect(parseReply('{"title":"Go"}')).toBeNull();
    expect(parseReply(`{"title":"Go","body":"${"a".repeat(400)}"}`)).toBeNull();
    expect(parseReply('{"title":"बेटा","body":"Start now."}')).toBeNull();
    expect(parseReply("no json here")).toBeNull();
  });
});

describe("buildPrompt", () => {
  it("sends only the message context, nothing else about the user", () => {
    const [system, user] = buildPrompt({
      persona: "mummy",
      language: "hinglish",
      intensity: 4,
      kind: "shout",
      tone: 4,
      firstName: "Mayank",
      tasks: [{ title: "OS revision", subject: "OS" }],
      recentSkips: 3,
    });
    expect(system.content).toContain("Mummy");
    expect(system.content).toContain("Roman script");
    expect(JSON.parse(user.content)).toEqual({
      situation: expect.any(String),
      tone: expect.stringContaining("Shouting"),
      intensity_1_to_5: 4,
      first_name: "Mayank",
      tasks: [{ title: "OS revision", subject: "OS" }],
      times_skipped_this_week: 3,
    });
  });
});

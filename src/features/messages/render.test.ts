import { describe, expect, it } from "vitest";
import { PERSONAS } from "@/features/settings/types";
import { BODY_MAX, renderTemplate, TITLE_MAX } from "./render";
import { TEMPLATES } from "./templates";
import type { MessageContext, MessageKind } from "./types";

const base: MessageContext = {
  persona: "mummy",
  language: "en",
  intensity: 3,
  kind: "start",
  tone: 1,
  firstName: "Mayank",
  tasks: [{ title: "DBMS revision", subject: "DBMS" }],
  recentSkips: 0,
};

const KINDS: MessageKind[] = [
  "start",
  "repeat",
  "shout",
  "grouped",
  "test",
  "greeting",
  "briefing",
  "briefing_empty",
  "checkin",
  "pep",
];

describe("templates", () => {
  it("has at least one title and body for every persona, language and kind", () => {
    for (const persona of PERSONAS) {
      for (const language of ["en", "hinglish"] as const) {
        for (const kind of KINDS) {
          const t = TEMPLATES[persona][language][kind];
          expect(t.titles.length, `${persona}/${language}/${kind} titles`).toBeGreaterThan(0);
          expect(t.bodies.length, `${persona}/${language}/${kind} bodies`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("has five body variants for every reminder kind", () => {
    for (const persona of PERSONAS) {
      for (const language of ["en", "hinglish"] as const) {
        for (const kind of ["start", "repeat", "shout", "grouped"] as const) {
          expect(TEMPLATES[persona][language][kind].bodies.length).toBeGreaterThanOrEqual(5);
        }
      }
    }
  });
});

describe("renderTemplate", () => {
  it("never says '0 days in a row' or '0 missed'", () => {
    for (let i = 0; i < 100; i++) {
      const msg = renderTemplate({
        ...base,
        kind: i % 2 ? "checkin" : "briefing",
        day: { done: 1, total: 3, missedYesterday: 0, streak: 0 },
      });
      expect(msg.body).not.toMatch(/\b0 (days|din)\b|\(0\)|\b0 (missed|chhoot)/);
    }
  });

  it("leaves out the 'still open' line when everything is done", () => {
    for (let i = 0; i < 50; i++) {
      const msg = renderTemplate({
        ...base,
        kind: "checkin",
        tasks: [],
        day: { done: 3, total: 3, missedYesterday: 0, streak: 0 },
      });
      expect(msg.body).not.toMatch(/your task|Still open|baaki/i);
    }
  });

  it("fills every placeholder", () => {
    for (const persona of PERSONAS) {
      for (const kind of KINDS) {
        for (let i = 0; i < 20; i++) {
          const day = i % 2 ? { done: 2, total: 4, missedYesterday: 1, streak: 5 } : undefined;
          const msg = renderTemplate({
            ...base,
            persona,
            kind,
            language: "mix",
            recentSkips: 3,
            day,
          });
          expect(msg.title).not.toMatch(/\{\w+\}/);
          expect(msg.body).not.toMatch(/\{\w+\}/);
          expect(msg.title.length).toBeLessThanOrEqual(TITLE_MAX);
          expect(msg.body.length).toBeLessThanOrEqual(BODY_MAX);
        }
      }
    }
  });

  it("never mentions a skip count below 2", () => {
    for (let i = 0; i < 50; i++) {
      const msg = renderTemplate({ ...base, kind: "shout", tone: 4, recentSkips: 0 });
      expect(msg.body).not.toMatch(/\b0 (times|baar)\b/);
    }
  });

  it("doesn't use subject lines when the task has no subject", () => {
    for (let i = 0; i < 50; i++) {
      const msg = renderTemplate({ ...base, tasks: [{ title: "Read notes", subject: null }] });
      expect(msg.body).not.toContain("Your study won't");
    }
  });

  it("lists tasks in grouped messages", () => {
    const msg = renderTemplate({
      ...base,
      kind: "grouped",
      tasks: [
        { title: "DSA", subject: null },
        { title: "OS", subject: null },
      ],
    });
    expect(msg.body).toMatch(/DSA|OS|2/);
  });

  it("avoids repeating the last body when it can", () => {
    const first = renderTemplate(base, { random: () => 0 });
    const second = renderTemplate(base, { random: () => 0, avoidBody: first.body });
    expect(second.body).not.toBe(first.body);
  });
});

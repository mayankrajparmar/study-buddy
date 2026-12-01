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
  "focus_break",
  "focus_done",
  "revision",
  "report",
];

const WEEK = {
  done: 12,
  planned: 15,
  missed: 2,
  best: "DSA",
  streak: 4,
  focusMinutes: 135,
  revisions: 3,
};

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
            focus: { minutes: 25, breakMinutes: 5 },
            week: kind === "report" ? WEEK : undefined,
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

  it("writes the report card from the week's numbers", () => {
    for (const persona of PERSONAS) {
      for (let i = 0; i < 20; i++) {
        const msg = renderTemplate({ ...base, persona, kind: "report", week: WEEK });
        expect(msg.body).not.toMatch(/Best: \.|: \.|0 missed/);
        expect(msg.body).toMatch(/12|DSA|4 days|4-day|4 din|2 h 15 min/);
      }
    }
  });

  it("leaves best subject and focus out of the report when there are none", () => {
    const week = { ...WEEK, best: null, focusMinutes: 0, missed: 0, streak: 1 };
    for (let i = 0; i < 30; i++) {
      const msg = renderTemplate({ ...base, kind: "report", week, language: "mix" });
      expect(msg.body).not.toMatch(/Best|best|0 min|0 missed|0 miss/);
    }
  });

  it("tells you the focus time and break length", () => {
    const msg = renderTemplate({
      ...base,
      kind: "focus_break",
      focus: { minutes: 25, breakMinutes: 5 },
      random: undefined,
    } as never);
    expect(msg.body).toMatch(/5/);
  });

  it("doesn't say '1 topics' in a revision line", () => {
    for (let i = 0; i < 30; i++) {
      const msg = renderTemplate({
        ...base,
        kind: "revision",
        tasks: [{ title: "Joins", subject: "DBMS" }],
        language: "mix",
      });
      expect(msg.body).toMatch(/Joins/);
      expect(msg.body).not.toMatch(/\b1 (old )?topics/);
    }
  });

  it("avoids repeating the last body when it can", () => {
    const first = renderTemplate(base, { random: () => 0 });
    const second = renderTemplate(base, { random: () => 0, avoidBody: first.body });
    expect(second.body).not.toBe(first.body);
  });
});

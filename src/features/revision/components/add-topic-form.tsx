"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { addTopicAction } from "../actions";

/** Add something studied outside the app, so it gets reviewed too. */
export function AddTopicForm({ today, subjects }: { today: string; subjects: string[] }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ topic: "", subject: "", notes: "", learnedOn: today });
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Plus aria-hidden /> Add a topic
      </Button>
    );
  }

  return (
    <form
      className="border-line bg-surface flex flex-col gap-4 rounded-lg border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await addTopicAction(form);
          if (result.ok) {
            toast.success(result.message ?? "Topic added");
            setForm({ topic: "", subject: "", notes: "", learnedOn: today });
            setOpen(false);
          } else toast.error(result.error);
        });
      }}
    >
      <Field label="Topic" htmlFor="topic">
        <Input
          id="topic"
          required
          value={form.topic}
          placeholder="e.g. SQL joins"
          onChange={(e) => setForm({ ...form, topic: e.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Subject" htmlFor="topic-subject">
          <Input
            id="topic-subject"
            list="topic-subjects"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <datalist id="topic-subjects">
            {subjects.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Studied on" htmlFor="topic-date">
          <Input
            id="topic-date"
            type="date"
            max={today}
            value={form.learnedOn}
            onChange={(e) => setForm({ ...form, learnedOn: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Notes (used for quizzes)" htmlFor="topic-notes">
        <Textarea
          id="topic-notes"
          rows={3}
          value={form.notes}
          placeholder="Key points, formulas, what to remember"
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          Add topic
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

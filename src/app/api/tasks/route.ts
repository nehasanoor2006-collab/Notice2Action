import { NextResponse } from "next/server";
import { z } from "zod";
import { insertActivityLog, mapTaskRow } from "@/lib/supabase/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PatchTaskSchema = z.object({
  taskId: z.string().uuid(),
  status: z.enum(["pending", "in_progress", "completed"]),
});

const CreateTaskSchema = z.object({
  opportunityId: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).nullable().optional(),
  category: z.enum(["document", "form", "step", "verification"]).default("step"),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
});

export async function PATCH(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = PatchTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid task update payload" }, { status: 400 });
    }

    const { taskId, status } = parsed.data;
    const { data, error } = await supabase
      .from("application_tasks")
      .update({
        status,
        completed_at: status === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", taskId)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || "Task not found" }, { status: 404 });
    }

    await insertActivityLog(supabase, {
      userId: user.id,
      opportunityId: data.opportunity_id,
      actionType: "task_update",
      stage: "action_plan",
      status: "completed",
      message: `Marked task "${data.title}" as ${status}.`,
      metadata: { taskId, status },
    });

    return NextResponse.json({ task: mapTaskRow(data) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update task" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = CreateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid task payload" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("application_tasks")
      .insert({
        opportunity_id: parsed.data.opportunityId,
        user_id: user.id,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        category: parsed.data.category,
        priority: parsed.data.priority,
        due_date: parsed.data.dueDate ?? null,
        status: "pending",
        sort_order: 99,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ task: mapTaskRow(data) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create task" },
      { status: 500 }
    );
  }
}

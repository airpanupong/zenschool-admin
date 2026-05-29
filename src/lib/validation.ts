import { z } from "zod";

const optionalText = z.preprocess(
  (val) => (val == null ? "" : val),
  z.string()
);

const phoneSchema = z
  .preprocess((val) => (val == null ? "" : String(val).trim()), z.string())
  .refine(
    (v) => {
      if (!v) return true;
      const d = v.replace(/\D/g, "");
      return d.length >= 9 && d.length <= 10;
    },
    { message: "phone" }
  );

const phoneRequired = z
  .string()
  .min(1, { message: "required" })
  .refine((v) => {
    const d = v.replace(/\D/g, "");
    return d.length >= 9 && d.length <= 10;
  }, { message: "phone" });

const pidSchema = z
  .string()
  .min(1, { message: "required" })
  .refine((v) => v.replace(/\D/g, "").length === 13, { message: "pid" });

export const gradeClassSchema = z.object({
  grade_level: z.string().min(1, { message: "required" }),
  section: z.string().min(1, { message: "required" }),
  homeroom_teacher_id: z.number().nullable().optional(),
  assistant_teacher_id: z.number().nullable().optional(),
  status: z.enum(["active", "inactive"]),
});

export const teacherSchema = z.object({
  first_name: z.string().min(1, { message: "required" }),
  last_name: z.string().min(1, { message: "required" }),
  phone: phoneSchema,
  status: z.enum(["active", "inactive"]),
});

const parentLinkSchema = z.object({
  parent_id: z.number(),
  relationship_type: z.string().min(1, { message: "required" }),
  relationship_other: optionalText.optional(),
});

export const studentSchema = z.object({
  student_code: z.string().trim().min(1, { message: "required" }).max(32, { message: "required" }),
  first_name: z.string().trim().min(1, { message: "required" }),
  last_name: z.string().trim().min(1, { message: "required" }),
  first_name_en: optionalText,
  last_name_en: optionalText,
  phone: phoneSchema,
  grade_class_id: z.coerce.number().refine((n) => Number.isFinite(n) && n >= 1, { message: "required" }),
  status: z.enum(["active", "inactive"]),
  parent_ids: z.array(z.number()).optional(),
  parents: z
    .array(parentLinkSchema)
    .optional()
    .superRefine((links, ctx) => {
      links?.forEach((link, i) => {
        if (link.relationship_type === "other" && !link.relationship_other?.trim()) {
          ctx.addIssue({
            code: "custom",
            message: "required",
            path: [i, "relationship_other"],
          });
        }
      });
    }),
});

export const parentSchema = z.object({
  first_name: z.string().min(1, { message: "required" }),
  last_name: z.string().min(1, { message: "required" }),
  first_name_en: z.string().optional().or(z.literal("")),
  last_name_en: z.string().optional().or(z.literal("")),
  phone: phoneRequired,
  pid: pidSchema,
  student_ids: z.array(z.number()).optional(),
  students: z
    .array(
      z.object({
        student_id: z.number(),
        relationship_type: z.string(),
        relationship_other: z.string().optional(),
      })
    )
    .optional(),
});

export const userSchema = z.object({
  username: z.string().min(3, { message: "required" }),
  email: z.string().email({ message: "email" }),
  password: z.string().min(6, { message: "minPassword" }),
  role: z.string(),
});

export const loginSchema = z.object({
  username: z.string().min(1, { message: "required" }),
  password: z.string().min(1, { message: "required" }),
});

export type ValidationKey = "required" | "email" | "phone" | "pid" | "minPassword";

const VALIDATION_KEYS: ValidationKey[] = ["required", "email", "phone", "pid", "minPassword"];

function issueToValidationKey(issue: z.ZodIssue): ValidationKey {
  if (VALIDATION_KEYS.includes(issue.message as ValidationKey)) {
    return issue.message as ValidationKey;
  }
  const path = issue.path.map(String).join(".");
  if (path.includes("phone")) return "phone";
  if (issue.code === "too_small" || issue.code === "invalid_type" || issue.code === "custom") {
    return "required";
  }
  return "required";
}

function fieldKeyFromPath(path: (string | number)[]): string {
  if (path.length === 0) return "form";
  if (path[0] === "parents" || typeof path[0] === "number") return "parent_links";
  return String(path[0]);
}

export function formatZodErrors(
  error: z.ZodError,
  mapMsg: (key: ValidationKey) => string
): Record<string, string> {
  const out: Record<string, string> = {};
  error.issues.forEach((issue) => {
    const field = fieldKeyFromPath(issue.path);
    const key = issueToValidationKey(issue);
    out[field] = mapMsg(key);
  });
  return out;
}

export function formatZodErrorMessages(
  error: z.ZodError,
  mapMsg: (key: ValidationKey) => string,
  labels: Record<string, string>
): string[] {
  return error.issues.map((issue) => {
    const field = fieldKeyFromPath(issue.path);
    const label = labels[field] || field;
    return `${label}: ${mapMsg(issueToValidationKey(issue))}`;
  });
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (!data || typeof data !== "object") return fallback;
  const body = data as {
    message?: string;
    detail?: string | { msg?: string; loc?: (string | number)[] }[];
    errors?: { message: string }[];
  };
  if (body.errors?.[0]?.message) return body.errors[0].message;
  if (typeof body.message === "string") return body.message;
  if (typeof body.detail === "string") return body.detail;
  if (Array.isArray(body.detail) && body.detail.length > 0) {
    const first = body.detail[0];
    if (typeof first === "object" && first && "msg" in first) {
      return String(first.msg);
    }
  }
  return fallback;
}

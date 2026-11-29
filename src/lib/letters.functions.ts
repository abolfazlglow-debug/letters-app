// توابع سمت سرور برای مدیریت نامه‌ها — فقط روی سرور اجرا می‌شوند
import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";

type AdminSession = { admin?: boolean };

const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = { count: 0, resetAt: 0 };

function sessionConfig() {
  const secret = process.env["SESSION_SECRET"];
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET باید حداقل ۳۲ کاراکتر در فایل .env تنظیم شده باشد.");
  }
  return {
    password: secret,
    name: "mothers-day-admin",
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

async function requireAdmin() {
  const s = await useSession<AdminSession>(sessionConfig());
  if (!s.data.admin) throw new Error("UNAUTHORIZED");
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function normalizePhone(raw: string): string {
  const english = raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\s\-()]/g, "");
  return english;
}

// ساخت کد تصادفی و غیرقابل حدس برای لینک خصوصی
function makeToken() {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    const now = Date.now();
    if (now > loginAttempts.resetAt) {
      loginAttempts.count = 0;
      loginAttempts.resetAt = now + LOGIN_WINDOW_MS;
    }
    if (loginAttempts.count >= MAX_LOGIN_ATTEMPTS) {
      return { ok: false as const, rateLimited: true as const };
    }

    const expected = process.env["ADMIN_PASSWORD"] ?? "";
    const a = createHash("sha256").update(data.password).digest();
    const b = createHash("sha256").update(expected).digest();
    if (!expected || !timingSafeEqual(a, b)) {
      loginAttempts.count += 1;
      return { ok: false as const };
    }

    loginAttempts.count = 0;
    const s = await useSession<AdminSession>(sessionConfig());
    await s.update({ admin: true });
    return { ok: true as const };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const s = await useSession<AdminSession>(sessionConfig());
  await s.clear();
  return { ok: true };
});

export const getAdminState = createServerFn({ method: "GET" }).handler(async () => {
  const s = await useSession<AdminSession>(sessionConfig());
  return { admin: !!s.data.admin };
});

export const listLetters = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = await admin();
  const { data, error } = await db
    .from("letters")
    .select("id, token, student_name, mother_name, phone, status, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const createLetter = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    if (!(d instanceof FormData)) throw new Error("فرم نامعتبر است");
    const file = d.get("image");
    const student = String(d.get("student_name") ?? "").trim();
    const phone = normalizePhone(String(d.get("phone") ?? "").trim());
    const mother = String(d.get("mother_name") ?? "").trim();
    if (!(file instanceof File)) throw new Error("تصویر نامه را انتخاب کنید");
    if (!["image/jpeg", "image/png"].includes(file.type)) throw new Error("فقط JPG یا PNG");
    if (file.size > 5 * 1024 * 1024) throw new Error("حجم تصویر بیش از ۵ مگابایت است");
    if (!student) throw new Error("نام دانش‌آموز الزامی است");
    if (!/^(?:\+?98|0)?9\d{9}$/.test(phone) && !/^\+?\d{8,15}$/.test(phone)) {
      throw new Error("شماره موبایل مادر معتبر نیست");
    }
    return { file, student, phone, mother };
  })
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    const token = makeToken();
    const ext = data.file.type === "image/png" ? "png" : "jpg";
    const path = `${token}.${ext}`;
    const up = await db.storage.from("letters").upload(path, data.file, { contentType: data.file.type });
    if (up.error) throw new Error(up.error.message);
    const { error } = await db.from("letters").insert({
      token,
      student_name: data.student,
      mother_name: data.mother || null,
      phone: data.phone,
      image_path: path,
    });
    if (error) {
      await db.storage.from("letters").remove([path]);
      throw new Error(error.message);
    }
    return { token };
  });

export const deleteLetter = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    const { data: row, error: fetchError } = await db
      .from("letters")
      .select("image_path")
      .eq("id", data.id)
      .single();
    if (fetchError) throw new Error(fetchError.message);
    if (row) {
      const { error: storageError } = await db.storage.from("letters").remove([row.image_path]);
      if (storageError) throw new Error(storageError.message);
    }
    const { error: delError } = await db.from("letters").delete().eq("id", data.id);
    if (delError) throw new Error(delError.message);
    return { ok: true };
  });

export const markSent = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await admin();
    const { error } = await db.from("letters").update({ status: "sent" }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// صفحه عمومی نامه: فقط با کد خصوصی، فقط همان یک نامه
export const getLetterByToken = createServerFn({ method: "GET" })
  .inputValidator((d: { token: string }) => d)
  .handler(async ({ data }) => {
    if (!/^[a-z0-9]{8,32}$/.test(data.token)) return null;
    const db = await admin();
    const { data: row } = await db
      .from("letters")
      .select("student_name, mother_name, image_path")
      .eq("token", data.token)
      .maybeSingle();
    if (!row) return null;
    const signed = await db.storage.from("letters").createSignedUrl(row.image_path, 60 * 60 * 24);
    return {
      studentName: row.student_name,
      motherName: row.mother_name,
      imageUrl: signed.data?.signedUrl ?? "",
    };
  });

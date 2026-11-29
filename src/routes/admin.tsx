// پنل مدیر مدرسه
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, Eye, LogOut, MessageSquare, Plus, Trash2, Upload } from "lucide-react";
import {
  adminLogin, adminLogout, createLetter, deleteLetter, getAdminState, listLetters, markSent,
} from "@/lib/letters.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Heart } from "@/components/Decorations";

const lettersQuery = queryOptions({ queryKey: ["letters"], queryFn: () => listLetters() });
const DEFAULT_SMS = "مادر عزیز [نام مادر]، نامه دست‌نویس [نام دانش‌آموز] برای شما آماده است: [لینک] — روز مادر مبارک 🌸";

export const Route = createFileRoute("/admin")({
  loader: async ({ context }) => {
    const state = await getAdminState();
    if (state.admin) await context.queryClient.ensureQueryData(lettersQuery);
    return state;
  },
  head: () => ({
    meta: [
      { title: "پنل مدیر — نامه‌های روز مادر" },
      { name: "description", content: "مدیریت نامه‌های دست‌نویس روز مادر." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "پنل مدیر — نامه‌های روز مادر" },
      { property: "og:description", content: "مدیریت نامه‌های دست‌نویس روز مادر." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { admin } = Route.useLoaderData();
  return admin ? <Dashboard /> : <Login />;
}

function Login() {
  const login = useServerFn(adminLogin);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      const password = String(new FormData(e.currentTarget).get("password") ?? "");
      const r = await login({ data: { password } });
      if (r.ok) {
        await router.invalidate();
      } else if ("rateLimited" in r && r.rateLimited) {
        toast.error("تعداد تلاش‌های ناموفق زیاد است. چند دقیقه دیگر امتحان کنید.");
      } else {
        toast.error("رمز وارد شده درست نیست");
      }
    } catch (err) {
      toast.error((err as Error).message || "خطا در ورود");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-border bg-card p-8 shadow-soft">
        <div className="text-center">
          <Heart className="mx-auto h-8 w-8 text-primary" />
          <h1 className="mt-2 text-xl font-bold">ورود مدیر مدرسه</h1>
        </div>
        <Label htmlFor="password">رمز ورود</Label>
        <Input id="password" name="password" type="password" required autoFocus />
        <Button type="submit" className="w-full" size="lg" disabled={busy}>ورود</Button>
      </form>
    </main>
  );
}

type Letter = Awaited<ReturnType<typeof listLetters>>[number];

function Dashboard() {
  const { data: letters } = useSuspenseQuery(lettersQuery);
  const qc = useQueryClient();
  const router = useRouter();
  const logout = useServerFn(adminLogout);
  const del = useServerFn(deleteLetter);
  const sent = useServerFn(markSent);
  const [addOpen, setAddOpen] = useState(false);
  const [smsText, setSmsText] = useState(DEFAULT_SMS);
  const refresh = () => qc.invalidateQueries({ queryKey: ["letters"] });
  const link = (l: Letter) => `${window.location.origin}/letter/${l.token}`;
  const sentCount = letters.filter((l) => l.status === "sent").length;

  function message(l: Letter) {
    return smsText
      .replace("[نام مادر]", l.mother_name || "")
      .replace("[نام دانش‌آموز]", l.student_name)
      .replace("[لینک]", link(l))
      .replace(/\s+،/, "،");
  }
  async function sendSms(l: Letter) {
    window.location.href = `sms:${l.phone}?body=${encodeURIComponent(message(l))}`;
    try {
      await sent({ data: { id: l.id } });
      refresh();
    } catch (e) {
      toast.error((e as Error).message || "خطا در ثبت وضعیت ارسال");
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">نامه‌های روز مادر 🌸</h1>
        <Button variant="ghost" onClick={async () => { await logout(); await router.invalidate(); }}>
          <LogOut /> خروج
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="کل نامه‌ها" value={letters.length} />
        <Stat label="ارسال‌شده" value={sentCount} />
        <Stat label="باقی‌مانده" value={letters.length - sentCount} />
      </div>

      <Button size="lg" className="mt-6 h-16 w-full rounded-2xl text-lg" onClick={() => setAddOpen(true)}>
        <Plus className="size-6" /> افزودن نامه جدید
      </Button>

      <details className="mt-6 rounded-2xl border border-border bg-card p-4">
        <summary className="cursor-pointer font-medium">متن پیامک (قابل ویرایش)</summary>
        <Textarea className="mt-3" rows={3} value={smsText} onChange={(e) => setSmsText(e.target.value)} />
        <p className="mt-2 text-xs text-muted-foreground">از [نام مادر]، [نام دانش‌آموز] و [لینک] استفاده کنید.</p>
      </details>

      <div className="mt-6 space-y-3">
        {letters.length === 0 && <p className="py-10 text-center text-muted-foreground">هنوز نامه‌ای اضافه نشده است.</p>}
        {letters.map((l) => (
          <div key={l.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-bold">{l.student_name}</div>
              <div className="text-sm text-muted-foreground">
                {l.mother_name ? `${l.mother_name} · ` : ""}<span dir="ltr">{l.phone}</span>
                {" · "}
                <span className={l.status === "sent" ? "text-primary" : ""}>{l.status === "sent" ? "ارسال شد ✓" : "ارسال نشده"}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(link(l)); toast.success("لینک کپی شد"); }}>
                <Copy /> کپی لینک
              </Button>
              <Button size="sm" onClick={() => sendSms(l)}><MessageSquare /> ارسال پیامک</Button>
              <Button size="sm" variant="outline" asChild>
                <a href={`/letter/${l.token}`} target="_blank" rel="noreferrer"><Eye /> مشاهده</a>
              </Button>
              <Button size="sm" variant="ghost" className="text-destructive" onClick={async () => {
                if (!confirm(`نامه ${l.student_name} حذف شود؟`)) return;
                try {
                  await del({ data: { id: l.id } });
                  refresh();
                  toast.success("حذف شد");
                } catch (e) {
                  toast.error((e as Error).message || "خطا در حذف نامه");
                }
              }}><Trash2 /> حذف</Button>
            </div>
          </div>
        ))}
      </div>

      <AddDialog open={addOpen} onOpenChange={setAddOpen} onDone={refresh} />
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-secondary p-4 text-center">
      <div className="text-3xl font-bold text-primary">{value.toLocaleString("fa-IR")}</div>
      <div className="text-sm text-secondary-foreground">{label}</div>
    </div>
  );
}

type Row = { file: File; student: string; mother: string; phone: string };

function FilePreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string>("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url ? <img src={url} alt="" className="h-16 w-16 rounded-lg object-cover" /> : <div className="h-16 w-16 rounded-lg bg-muted" />;
}

function AddDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const create = useServerFn(createLetter);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);

  function pick(files: FileList | null) {
    if (!files) return;
    const valid: Row[] = [];
    for (const f of Array.from(files)) {
      if (f.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png"].includes(f.type)) {
        toast.error(`«${f.name}» باید JPG یا PNG و کمتر از ۵ مگابایت باشد`);
      } else {
        valid.push({ file: f, student: "", mother: "", phone: "" });
      }
    }
    setRows((r) => [...r, ...valid]);
  }
  const update = (i: number, k: keyof Omit<Row, "file">, v: string) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, [k]: v } : row)));

  async function save() {
    if (rows.some((r) => !r.student.trim() || !r.phone.trim())) {
      toast.error("نام دانش‌آموز و شماره مادر برای همه نامه‌ها لازم است");
      return;
    }
    setBusy(true);
    let ok = 0;
    for (const r of rows) {
      const fd = new FormData();
      fd.append("image", r.file);
      fd.append("student_name", r.student);
      fd.append("mother_name", r.mother);
      fd.append("phone", r.phone);
      try { await create({ data: fd }); ok++; } catch (e) { toast.error(`${r.student}: ${(e as Error).message}`); }
    }
    setBusy(false);
    if (ok) toast.success(`${ok.toLocaleString("fa-IR")} نامه اضافه شد و لینک‌ها ساخته شدند`);
    setRows([]); onDone(); onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>افزودن نامه جدید</DialogTitle></DialogHeader>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border bg-muted p-6 text-center">
          <Upload className="h-8 w-8 text-primary" />
          <span className="font-medium">انتخاب تصویر نامه‌ها (می‌توانید چند تصویر را با هم انتخاب کنید)</span>
          <span className="text-xs text-muted-foreground">JPG یا PNG، حداکثر ۵ مگابایت</span>
          <input type="file" accept="image/jpeg,image/png" multiple className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
        </label>
        <div className="space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="grid gap-2 rounded-2xl border border-border p-3 sm:grid-cols-[64px_1fr_1fr_1fr_auto] sm:items-center">
              <FilePreview file={r.file} />
              <Input placeholder="نام دانش‌آموز *" value={r.student} onChange={(e) => update(i, "student", e.target.value)} />
              <Input placeholder="موبایل مادر *" dir="ltr" inputMode="tel" value={r.phone} onChange={(e) => update(i, "phone", e.target.value)} />
              <Input placeholder="نام مادر (اختیاری)" value={r.mother} onChange={(e) => update(i, "mother", e.target.value)} />
              <Button variant="ghost" size="icon" onClick={() => setRows((x) => x.filter((_, j) => j !== i))}><Trash2 /></Button>
            </div>
          ))}
        </div>
        {rows.length > 0 && (
          <Button size="lg" onClick={save} disabled={busy}>
            {busy ? "در حال ذخیره…" : `ذخیره ${rows.length.toLocaleString("fa-IR")} نامه`}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

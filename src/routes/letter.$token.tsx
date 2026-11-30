// صفحه نامه برای مادر — فقط با لینک خصوصی
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { getLetterByToken } from "@/lib/letters.functions";
import { Butterfly, Flower, Heart } from "@/components/Decorations";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/letter/$token")({
  loader: ({ params }) => getLetterByToken({ data: { token: params.token } }),
  head: () => ({
    meta: [
      { title: "نامه‌ای از دل فرزندتان 🌸" },
      { name: "description", content: "یک نامه دست‌نویس به مناسبت روز مادر." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "نامه‌ای از دل فرزندتان" },
      { property: "og:description", content: "یک نامه دست‌نویس به مناسبت روز مادر." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LetterPage,
});

function LetterPage() {
  const letter = Route.useLoaderData();
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpened(true), 1300);
    return () => clearTimeout(t);
  }, []);

  if (!letter) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <Heart className="h-10 w-10 text-primary" />
        <h1 className="text-xl font-bold">این نامه پیدا نشد</h1>
        <p className="text-muted-foreground">لطفاً لینک را دوباره از پیامک بررسی کنید.</p>
      </main>
    );
  }

  async function download() {
    try {
      const res = await fetch(letter!.imageUrl);
      if (!res.ok) throw new Error("خطا در دریافت تصویر");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `نامه-${letter!.studentName}.${blob.type.includes("png") ? "png" : "jpg"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error("دانلود مستقیم انجام نشد؛ تصویر در تب جدید باز می‌شود.");
      window.open(letter!.imageUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <main className="relative flex-1 overflow-hidden px-4 pb-12 pt-10">
      <Flower className="animate-float absolute -right-4 top-8 h-16 w-16 text-blush" />
      <Butterfly className="animate-float absolute left-6 top-24 h-10 w-12 text-primary/60 [animation-delay:1s]" />
      <Heart className="animate-float absolute right-10 bottom-24 h-6 w-6 text-primary/40 [animation-delay:2s]" />
      <Flower className="animate-float absolute -left-6 bottom-10 h-20 w-20 text-blush [animation-delay:3s]" />

      <div className="relative mx-auto flex max-w-xl flex-col items-center text-center">
        <h1 className="font-display text-5xl leading-tight text-primary sm:text-6xl">روز مادر مبارک</h1>
        <p className="mt-3 text-lg text-foreground">
          {letter.motherName ? `${letter.motherName} عزیز،` : "مادر عزیز،"} این نامه را{" "}
          <span className="font-bold text-primary">{letter.studentName}</span> با تمام عشقش برایتان نوشته است
        </p>

        <div className="relative mt-8 w-full [perspective:1200px]">
          {!opened && (
            <div className="absolute inset-x-0 top-0 z-10 mx-auto flex h-48 max-w-sm items-start justify-center">
              <div className="animate-flap h-24 w-full rounded-t-2xl bg-blush [clip-path:polygon(0_0,100%_0,50%_100%)]" />
            </div>
          )}
          <div className="animate-envelope rounded-3xl border border-border bg-card p-3 shadow-soft">
            <img src={letter.imageUrl} alt={`نامه ${letter.studentName}`} className="w-full rounded-2xl" />
          </div>
        </div>

        <Button onClick={download} size="lg" className="mt-8 rounded-full px-8">
          <Download /> دانلود نامه
        </Button>
     <div className="mt-10 flex flex-col items-center gap-2 text-center">
  <p className="text-sm font-medium text-muted-foreground">
    با عشق، مدرسه فرهنگ و ادب
  </p>
  <p className="text-xs text-muted-foreground/70">
    سازنده: ابوالفضل مرادی
  </p>
  <Heart className="mt-1 h-4 w-4 text-primary" />
</div>
      </div>
    </main>
  );
}

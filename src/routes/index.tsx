import { createFileRoute, Link } from "@tanstack/react-router";
import { Flower, Heart } from "@/components/Decorations";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "نامه‌های روز مادر" },
      { name: "description", content: "نامه‌های دست‌نویس دانش‌آموزان برای مادرانشان به مناسبت روز مادر." },
      { property: "og:title", content: "نامه‌های روز مادر" },
      { property: "og:description", content: "نامه‌های دست‌نویس دانش‌آموزان برای مادرانشان." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      <Flower className="animate-float h-16 w-16 text-blush" />
      <h1 className="font-display text-5xl text-primary">روز مادر مبارک</h1>
      <p className="max-w-md text-muted-foreground">
        نامه‌های دست‌نویس فرزندان، با عشق برای مادران. اگر پیامکی دریافت کرده‌اید، روی لینک داخل آن بزنید.
      </p>
      <Heart className="h-5 w-5 text-primary" />
      <Link to="/admin" className="mt-6 text-xs text-muted-foreground underline-offset-4 hover:underline">ورود مدیر</Link>
    </main>
  );
}

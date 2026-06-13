import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="tradau-motif mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-5 px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Compass className="size-8" />
      </span>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-primary">Không tìm thấy</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">Hoạt động này chưa được công bố</h1>
        <p className="text-on-surface-variant">
          Hoạt động có thể đang ở trạng thái nháp, đã hết hạn hoặc không tồn tại trong dữ liệu mẫu.
        </p>
      </div>
      <Button asChild>
        <Link href="/">Quay lại bảng tin</Link>
      </Button>
    </main>
  );
}

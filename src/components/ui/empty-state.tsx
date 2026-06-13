import { Filter, SearchX } from "lucide-react";

export function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="tradau-motif flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-primary/25 bg-surface-container-low/70 p-10 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-surface-white text-primary shadow-[0_4px_16px_rgba(0,85,165,0.08)]">
        <SearchX aria-hidden="true" className="size-7" />
      </div>
      <div className="flex max-w-md flex-col gap-1.5">
        <h2 className="text-lg font-bold text-on-surface">Không tìm thấy hoạt động phù hợp</h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          Thử bỏ bớt bộ lọc hoặc đổi từ khóa để xem thêm hoạt động đang được công bố trên bảng tin TDMU.
        </p>
      </div>
      <button
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(0,85,165,0.25)] transition-colors hover:bg-primary-container active:translate-y-px"
        onClick={onClear}
        type="button"
      >
        <Filter className="size-3.5" />
        Xóa bộ lọc
      </button>
    </div>
  );
}

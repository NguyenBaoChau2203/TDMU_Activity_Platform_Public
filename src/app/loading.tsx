import { AppShell } from "@/components/layout/app-shell";
import { Icon } from "@/components/ui/icon";

export default function Loading() {
  return (
    <AppShell boxed={false}>
      <section
        aria-busy="true"
        aria-live="polite"
        className="w-full px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mx-auto grid w-full max-w-[1400px] gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_360px]">
          <div className="hidden rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) lg:block">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon name="loader" className="animate-spin text-lg" />
              </span>
              <div className="h-4 w-24 rounded bg-surface-container-high" />
            </div>
            <div className="space-y-3">
              <div className="h-10 rounded-lg bg-surface-container-low" />
              <div className="h-8 rounded-lg bg-surface-container-low" />
              <div className="h-8 rounded-lg bg-surface-container-low" />
              <div className="h-8 rounded-lg bg-surface-container-low" />
            </div>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-outline-variant/60 pb-3">
              <div className="h-4 w-40 rounded bg-surface-container-high" />
              <Icon name="loader" className="animate-spin text-xl text-primary" />
            </div>
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                className="flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-white p-3 shadow-(--shadow-soft) sm:flex-row"
                key={index}
              >
                <div className="h-36 rounded-xl bg-surface-container-low sm:h-auto sm:min-h-[8.5rem] sm:w-48" />
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-1">
                  <div className="space-y-3">
                    <div className="h-5 w-24 rounded-full bg-surface-container-low" />
                    <div className="h-5 w-4/5 rounded bg-surface-container-high" />
                    <div className="h-4 w-3/5 rounded bg-surface-container-low" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 w-2/3 rounded bg-surface-container-low" />
                    <div className="h-4 w-1/2 rounded bg-surface-container-low" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden h-[calc(100vh-8rem)] min-h-[520px] rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) xl:block">
            <div className="mb-4 h-40 rounded-xl bg-surface-container-low" />
            <div className="space-y-3">
              <div className="h-5 w-4/5 rounded bg-surface-container-high" />
              <div className="h-4 w-2/3 rounded bg-surface-container-low" />
              <div className="h-4 w-full rounded bg-surface-container-low" />
              <div className="h-4 w-5/6 rounded bg-surface-container-low" />
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

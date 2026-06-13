"use client";

import { Input } from "@/components/ui/input";
import { Icon } from "@/components/ui/icon";
import { getCategoryStyle, type CategoryAccent } from "@/lib/category-style";
import type { ActivityCategory, ActivityFilters, Organization } from "@/lib/types";

type ActivityFiltersProps = {
  filters: ActivityFilters;
  categories: ActivityCategory[];
  organizations: Organization[];
  onChange: (filters: ActivityFilters) => void;
  onClear: () => void;
  embedded?: boolean;
};

export function ActivityFiltersPanel({
  filters,
  categories,
  organizations,
  onChange,
  onClear,
  embedded = false,
}: ActivityFiltersProps) {
  const activeCategories = categories.filter((category) => category.isActive !== false);
  const activeOrganizations = organizations.filter((organization) => organization.isActive !== false);

  return (
    <section
      aria-label="Bộ lọc hoạt động"
      className={
        embedded
          ? "w-full"
          : "w-full shrink-0 bg-surface-white border border-outline-variant rounded-2xl p-4 shadow-(--shadow-soft)"
      }
    >
      {!embedded && (
        <div className="flex items-center justify-between border-b border-outline-variant/60 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon name="filter_list" className="text-lg" />
            </span>
            <div>
              <h2 className="text-title-md font-bold text-on-surface leading-none">Bộ lọc</h2>
              <p className="text-xs text-on-surface-variant/80 mt-1">Tìm theo chủ đề</p>
            </div>
          </div>
          <button
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={onClear}
            type="button"
          >
            <Icon name="rotate_left" className="text-base" />
            Xóa bộ lọc
          </button>
        </div>
      )}

      <div className="flex flex-col gap-5">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-on-surface" htmlFor="activity-search">
            Tìm kiếm hoạt động
          </label>
          <div className="relative">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg" />
            <Input
              aria-label="Tìm kiếm"
              className="pl-9 pr-4 py-2 border border-outline-variant rounded-lg text-body-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-surface-white w-full h-10 text-on-surface placeholder:text-on-surface-variant/60"
              id="activity-search"
              onChange={(event) => onChange({ ...filters, query: event.target.value })}
              placeholder="Tên, địa điểm, chủ đề..."
              value={filters.query}
            />
          </div>
        </div>

        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant/90">
            Chủ đề
          </span>
          <nav className="flex flex-col gap-1">
            <CategoryButton
              accent="blue"
              active={filters.categoryId === "all"}
              iconName="dashboard"
              label="Tất cả hoạt động"
              onClick={() => onChange({ ...filters, categoryId: "all" })}
            />
            {activeCategories.map((category) => {
              const style = getCategoryStyle(category);

              return (
                <CategoryButton
                  accent={style.accent}
                  active={filters.categoryId === category.id}
                  iconName={style.iconName}
                  key={category.id}
                  label={category.name}
                  onClick={() => onChange({ ...filters, categoryId: category.id })}
                />
              );
            })}
          </nav>
        </div>

        <div className="border-t border-outline-variant/60 pt-4">
          <label className="mb-1.5 block text-xs font-semibold text-on-surface" htmlFor="filter-organization">
            Đơn vị tổ chức
          </label>
          <FilterSelect
            ariaLabel="Đơn vị tổ chức"
            iconName="corporate_fare"
            id="filter-organization"
            onChange={(organizationId) => onChange({ ...filters, organizationId })}
            value={filters.organizationId}
          >
            <option value="all">Tất cả đơn vị</option>
            {activeOrganizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </FilterSelect>
        </div>

        <div className="border-t border-outline-variant/60 pt-4">
          <h3 className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant/90">
            Trạng thái
          </h3>
          <div className="space-y-1">
            <StatusCheckbox
              checked={filters.deadlineStatus === "open"}
              dotClass="bg-success"
              label="Còn hạn đăng ký"
              onToggle={(checked) => onChange({ ...filters, deadlineStatus: checked ? "open" : "all" })}
            />
            <StatusCheckbox
              checked={filters.deadlineStatus === "closingSoon"}
              dotClass="bg-warning"
              label="Sắp hết hạn"
              onToggle={(checked) => onChange({ ...filters, deadlineStatus: checked ? "closingSoon" : "all" })}
            />
            <StatusCheckbox
              checked={filters.deadlineStatus === "closed"}
              dotClass="bg-coral"
              label="Đã đóng"
              onToggle={(checked) => onChange({ ...filters, deadlineStatus: checked ? "closed" : "all" })}
            />
            <StatusCheckbox
              checked={filters.participationStatus === "registered"}
              dotClass="bg-primary"
              label="Đã đăng ký"
              onToggle={(checked) =>
                onChange({ ...filters, participationStatus: checked ? "registered" : "all" })
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function StatusCheckbox({
  label,
  dotClass,
  checked,
  onToggle,
}: {
  label: string;
  dotClass: string;
  checked: boolean;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 cursor-pointer rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-container-low">
      <input
        checked={checked}
        className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary/40 cursor-pointer accent-primary"
        onChange={(event) => onToggle(event.target.checked)}
        type="checkbox"
      />
      <span className="flex items-center gap-2 text-body-md text-on-surface">
        <span className={`size-2 rounded-full ${dotClass}`} />
        {label}
      </span>
    </label>
  );
}

function CategoryButton({
  label,
  active,
  accent,
  iconName,
  onClick,
}: {
  label: string;
  active: boolean;
  accent: CategoryAccent;
  iconName: string;
  onClick: () => void;
}) {
  const style = categoryButtonAccentClass(accent, active);

  return (
    <button
      className={`w-full cursor-pointer rounded-lg border px-3 py-2 flex items-center gap-3 text-left text-body-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${style.button}`}
      onClick={onClick}
      type="button"
    >
      <span className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${style.icon}`}>
        <Icon name={iconName} className="text-lg" />
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

function categoryButtonAccentClass(accent: CategoryAccent, active: boolean) {
  const map: Record<CategoryAccent, { button: string; icon: string; activeButton: string; activeIcon: string }> = {
    blue: {
      button: "border-transparent text-on-surface-variant hover:border-primary/25 hover:bg-surface-container-low hover:text-primary",
      icon: "bg-surface-container text-primary",
      activeButton: "border-primary/30 bg-surface-container text-primary-strong font-semibold shadow-[0_2px_8px_rgba(0,85,165,0.14)]",
      activeIcon: "bg-primary text-white",
    },
    green: {
      button: "border-transparent text-on-surface-variant hover:border-success/25 hover:bg-success-surface/55 hover:text-success",
      icon: "bg-success-surface text-success",
      activeButton: "border-success/30 bg-success-surface text-success font-semibold shadow-[0_2px_8px_rgba(27,143,90,0.14)]",
      activeIcon: "bg-success text-white",
    },
    violet: {
      button: "border-transparent text-on-surface-variant hover:border-violet/25 hover:bg-violet-surface/60 hover:text-violet",
      icon: "bg-violet-surface text-violet",
      activeButton: "border-violet/30 bg-violet-surface text-violet font-semibold shadow-[0_2px_8px_rgba(109,75,182,0.14)]",
      activeIcon: "bg-violet text-white",
    },
    amber: {
      button: "border-transparent text-on-surface-variant hover:border-warning/25 hover:bg-warning-surface/65 hover:text-warning",
      icon: "bg-warning-surface text-warning",
      activeButton: "border-warning/30 bg-warning-surface text-warning font-semibold shadow-[0_2px_8px_rgba(184,115,10,0.14)]",
      activeIcon: "bg-warning text-white",
    },
    cyan: {
      button: "border-transparent text-on-surface-variant hover:border-secondary/25 hover:bg-[#d8f3ff]/70 hover:text-secondary",
      icon: "bg-[#d8f3ff] text-secondary",
      activeButton: "border-secondary/30 bg-[#d8f3ff] text-secondary font-semibold shadow-[0_2px_8px_rgba(0,101,141,0.14)]",
      activeIcon: "bg-secondary text-white",
    },
    coral: {
      button: "border-transparent text-on-surface-variant hover:border-coral/25 hover:bg-coral-surface/60 hover:text-coral",
      icon: "bg-coral-surface text-coral",
      activeButton: "border-coral/30 bg-coral-surface text-coral font-semibold shadow-[0_2px_8px_rgba(200,73,47,0.14)]",
      activeIcon: "bg-coral text-white",
    },
  };
  const selected = map[accent];

  return {
    button: active ? selected.activeButton : selected.button,
    icon: active ? selected.activeIcon : selected.icon,
  };
}

function FilterSelect({
  children,
  id,
  value,
  onChange,
  iconName,
  ariaLabel,
}: {
  children: React.ReactNode;
  id: string;
  value: string;
  onChange: (value: string) => void;
  iconName: string;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg" name={iconName} />
      <select
        aria-label={ariaLabel}
        className="w-full cursor-pointer appearance-none rounded-lg border border-outline-variant bg-surface-white pl-9 pr-9 py-2 text-body-sm text-on-surface shadow-sm transition-colors hover:border-primary/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
        id={id}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {children}
      </select>
      <Icon
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg"
        name="keyboard_arrow_down"
      />
    </div>
  );
}

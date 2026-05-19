import type { PageResult } from "@/lib/pagination";

type ListStateSummaryProps<T> = {
  activeFilters?: string[];
  page: PageResult<T>;
};

export function ListStateSummary<T>({
  activeFilters = [],
  page,
}: ListStateSummaryProps<T>) {
  return (
    <p className="list-state-summary">
      <span>
        총 {page.totalItems}개 · {page.currentPage}/{page.totalPages}페이지
      </span>
      {activeFilters.length > 0 ? (
        <span>조건: {activeFilters.join(" · ")}</span>
      ) : null}
    </p>
  );
}

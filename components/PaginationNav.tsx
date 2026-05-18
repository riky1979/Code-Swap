import Link from "next/link";
import { PageResult } from "@/lib/pagination";

type PaginationNavProps<T> = {
  ariaLabel: string;
  getHref: (page: number) => string;
  page: PageResult<T>;
};

export function PaginationNav<T>({ ariaLabel, getHref, page }: PaginationNavProps<T>) {
  if (page.totalItems === 0) {
    return null;
  }

  const isFirstPage = page.currentPage === 1;
  const isLastPage = page.currentPage === page.totalPages;

  return (
    <nav className="pagination" aria-label={ariaLabel}>
      <Link
        aria-disabled={isFirstPage}
        className={
          isFirstPage
            ? "secondary-action compact-action disabled"
            : "secondary-action compact-action"
        }
        href={getHref(page.currentPage - 1)}
      >
        이전
      </Link>
      <span>
        {page.currentPage} / {page.totalPages} · {page.totalItems}개
      </span>
      <Link
        aria-disabled={isLastPage}
        className={
          isLastPage
            ? "secondary-action compact-action disabled"
            : "secondary-action compact-action"
        }
        href={getHref(page.currentPage + 1)}
      >
        다음
      </Link>
    </nav>
  );
}

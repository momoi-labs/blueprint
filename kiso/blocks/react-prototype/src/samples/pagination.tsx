import { useState } from "react";
import {
  Pagination,
  PaginationNext,
  PaginationPage,
  PaginationPrevious,
} from "@momoi-labs/kiso-react";

const pageSize = 10;

export function BackupPages({ total = 28 }: { total?: number }) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Pagination aria-label="Backup pages">
      <PaginationPrevious
        disabled={page === 1}
        onClick={() => setPage(page - 1)}
      />
      {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
        <PaginationPage
          key={number}
          active={number === page}
          aria-label={`Page ${number}`}
          onClick={() => setPage(number)}
        >
          {number}
        </PaginationPage>
      ))}
      <PaginationNext
        disabled={page === pages}
        onClick={() => setPage(page + 1)}
      />
    </Pagination>
  );
}

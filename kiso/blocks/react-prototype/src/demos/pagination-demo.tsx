import { useState } from "react";
import { Pagination, PaginationNext, PaginationPage, PaginationPrevious } from "@momoi-labs/kiso-react";

export function PaginationDemo() {
  const [page, setPage] = useState(1);
  return (
    <div className="stack">
      <Pagination aria-label="Example pagination">
        <PaginationPrevious
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        />
        {[1, 2, 3].map((n) => (
          <PaginationPage
            key={n}
            active={page === n}
            onClick={() => setPage(n)}
          >
            {n}
          </PaginationPage>
        ))}
        <PaginationNext
          disabled={page === 3}
          onClick={() => setPage(page + 1)}
        />
      </Pagination>
      <p className="muted t-label" role="status">
        Page {page} of 3 / records {(page - 1) * 10 + 1} to {page * 10}
      </p>
    </div>
  );
}

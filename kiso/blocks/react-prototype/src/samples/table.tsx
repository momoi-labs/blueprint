import { Fragment, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import {
  Button,
  Checkbox,
  EmptyState,
  EmptyStateActions,
  EmptyStateTitle,
  Pagination,
  PaginationNext,
  PaginationPage,
  PaginationPrevious,
  Search,
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
  type TableProps,
} from "@momoi-labs/kiso-react";

type Parameter = {
  name: string;
  current: number;
  recommended: number;
  detail?: string;
};

const parameters: Parameter[] = [
  { name: "shared_buffers", current: 128, recommended: 512 },
  {
    name: "work_mem",
    current: 4,
    recommended: 10,
    detail:
      "Memory is allocated per operation. Account for concurrent operations before choosing a value.",
  },
  { name: "maintenance_work_mem", current: 64, recommended: 128 },
  { name: "effective_cache_size", current: 4096, recommended: 1536 },
  { name: "wal_buffers", current: 4, recommended: 16 },
  { name: "max_wal_size", current: 1024, recommended: 4096 },
  { name: "min_wal_size", current: 80, recommended: 1024 },
  { name: "temp_buffers", current: 8, recommended: 8 },
  { name: "logical_decoding_work_mem", current: 64, recommended: 32 },
];

const columns = [
  { key: "name", label: "Parameter" },
  { key: "current", label: "Default" },
  { key: "recommended", label: "Recommended" },
] as const;

type Sort = {
  key: (typeof columns)[number]["key"];
  direction: "ascending" | "descending";
};

const pageSize = 4;

function formatSize(megabytes: number) {
  return megabytes < 1024 ? `${megabytes} MB` : `${megabytes / 1024} GB`;
}

function compareBy({ key, direction }: Sort) {
  return (a: Parameter, b: Parameter) => {
    const order =
      key === "name" ? a.name.localeCompare(b.name) : a[key] - b[key];
    return direction === "ascending" ? order : -order;
  };
}

export function MemoryTable({
  density = "comfortable",
  frame = "default",
  header = "tinted",
}: Pick<TableProps, "density" | "header"> & { frame?: "default" | "none" }) {
  const id = useId();
  const filterInput = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<Sort | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [opened, setOpened] = useState<string[]>([]);
  const [requestedPage, setPage] = useState(1);

  const matches = parameters.filter((parameter) =>
    parameter.name.includes(filter.trim().toLowerCase()),
  );
  if (sort) matches.sort(compareBy(sort));

  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(requestedPage, pages);
  const start = (page - 1) * pageSize;
  const rows = matches.slice(start, start + pageSize);
  const selectedHere = rows.filter((row) => selected.includes(row.name));

  function changeFilter(value: string) {
    setFilter(value);
    setPage(1);
  }

  function changeSort(key: Sort["key"]) {
    if (sort?.key !== key) setSort({ key, direction: "ascending" });
    else if (sort.direction === "ascending")
      setSort({ key, direction: "descending" });
    else setSort(null);
    setPage(1);
  }

  function select(names: string[], checked: boolean) {
    const others = selected.filter((name) => !names.includes(name));
    setSelected(checked ? [...others, ...names] : others);
  }

  function toggleDetail(name: string) {
    setOpened(
      opened.includes(name)
        ? opened.filter((other) => other !== name)
        : [...opened, name],
    );
  }

  return (
    <TableFrame frame={frame}>
      <div className="table-toolbar row-wrap">
        <Search
          ref={filterInput}
          aria-label="Filter parameters"
          placeholder="Filter parameters"
          value={filter}
          onChange={(event) => changeFilter(event.target.value)}
        />
        <span role="status" className="muted t-label">
          {selected.length} selected
        </span>
        {selected.length > 0 && (
          <Button
            size="sm"
            onClick={() => {
              setSelected([]);
              filterInput.current?.focus();
            }}
          >
            Clear selection
          </Button>
        )}
      </div>
      <Table density={density} header={header} aria-label="Memory comparison">
        <TableHeader>
          <TableRow>
            <TableHead className="col-tight">
              <Checkbox
                aria-label="Select all rows on this page"
                disabled={rows.length === 0}
                checked={
                  selectedHere.length === 0
                    ? false
                    : selectedHere.length === rows.length || "indeterminate"
                }
                onCheckedChange={(checked) =>
                  select(
                    rows.map((row) => row.name),
                    checked === true,
                  )
                }
              />
            </TableHead>
            {columns.map(({ key, label }) => {
              const direction = sort?.key === key ? sort.direction : "none";
              const Icon = {
                ascending: ArrowUp,
                descending: ArrowDown,
                none: ArrowUpDown,
              }[direction];
              return (
                <TableHead
                  key={key}
                  className={key === "name" ? undefined : "num"}
                  aria-sort={direction}
                >
                  <button
                    type="button"
                    className="th-sort"
                    onClick={() => changeSort(key)}
                  >
                    {label}
                    <Icon className="icon icon-sm" aria-hidden="true" />
                  </button>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ name, current, recommended, detail }) => {
            const open = opened.includes(name);
            return (
              <Fragment key={name}>
                <TableRow aria-selected={selected.includes(name)}>
                  <TableCell className="col-tight">
                    <Checkbox
                      aria-label={`Select ${name}`}
                      checked={selected.includes(name)}
                      onCheckedChange={(checked) =>
                        select([name], checked === true)
                      }
                    />
                  </TableCell>
                  <TableCell className="mono">
                    {detail ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-expanded={open}
                        aria-controls={`${id}-${name}`}
                        onClick={() => toggleDetail(name)}
                      >
                        <span aria-hidden="true">{open ? "−" : "+"}</span>
                        <span className="mono">{name}</span>
                      </Button>
                    ) : (
                      name
                    )}
                  </TableCell>
                  <TableCell className="num">{formatSize(current)}</TableCell>
                  <TableCell className="num">
                    {formatSize(recommended)}
                  </TableCell>
                </TableRow>
                {detail && (
                  <TableRow
                    id={`${id}-${name}`}
                    hidden={!open}
                    className="table-detail"
                  >
                    <TableCell colSpan={4}>
                      <p>{detail}</p>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={4}>
                <EmptyState variant="no-results" size="sm">
                  <EmptyStateTitle>
                    No parameter matches “{filter.trim()}”
                  </EmptyStateTitle>
                  <EmptyStateActions>
                    <Button
                      size="sm"
                      onClick={() => {
                        changeFilter("");
                        filterInput.current?.focus();
                      }}
                    >
                      Clear filter
                    </Button>
                  </EmptyStateActions>
                </EmptyState>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="table-footer row-wrap">
        <span role="status">
          {matches.length === 0
            ? "0 parameters"
            : `${start + 1} to ${start + rows.length} of ${matches.length} parameters`}
        </span>
        <Pagination aria-label="Parameter pages">
          <PaginationPrevious
            aria-disabled={page === 1}
            onClick={() => setPage(Math.max(1, page - 1))}
          />
          {Array.from({ length: pages }, (_, index) => index + 1).map(
            (number) => (
              <PaginationPage
                key={number}
                active={number === page}
                aria-label={`Page ${number}`}
                onClick={() => setPage(number)}
              >
                {number}
              </PaginationPage>
            ),
          )}
          <PaginationNext
            aria-disabled={page === pages}
            onClick={() => setPage(Math.min(pages, page + 1))}
          />
        </Pagination>
      </div>
    </TableFrame>
  );
}

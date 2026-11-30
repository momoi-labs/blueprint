# Logging and structured log format

The default logging contract for Momoi Labs services, daemons, agents, and CLI
tools. Every service emits one flat, OpenTelemetry-aligned JSON shape by
default, with a compact human-readable mode for local terminals, so logs
correlate, filter, and read the same everywhere.

This standard was extracted from [`blue-storage`](https://github.com/sebawebber/blue-storage)
and adapted for Momoi Labs' Rust services and CLIs.

## Rules

1. **Use the defaults.** Deviate only for a concrete product need, and record
   the reason in the project's ADRs.
2. **Keep logging lightweight.** Emit structured JSON to stdout/stderr with
   `tracing` and `tracing-subscriber`. Do not add an OpenTelemetry SDK or OTLP
   exporter until a project actually needs push export.
3. **Leave existing choices alone.** A project that already differs keeps its
   choice until a deliberate migration or real need justifies changing it. Do
   not migrate as a side effect of unrelated work.
4. **Grow this pattern from practice.** Add new fields, exporters, or language
   bindings only after they have worked in a real project.

## Format and CLI selection

Every service supports two output formats:

| Format | Flag / env value | When to use | Output |
| --- | --- | --- | --- |
| **Structured JSON** *(default)* | `json` | Production, containers, `systemd`, log collectors, tests | One flat NDJSON object per line |
| **Compact terminal** | `pretty` | Local development and interactive debugging | Single-line human-readable `tracing-subscriber` output (`timestamp LEVEL target: message key=value`) |

- **`json` is always the default** for services and daemons so stdout is
  collector-ready without extra flags.
- **`pretty` means single-line compact terminal output** (the default
  `tracing_subscriber::fmt()` formatter), not multi-line indented blocks. It
  stays scannable and `grep`-friendly in local runs such as
  `mise run start -- --log-format=pretty`.
- **CLI flag and environment variable:** expose `--log-format <json|pretty>`
  backed by `<APP>_LOG_FORMAT` (for example, `BLUE_STORAGE_LOG_FORMAT` or
  `PG_YARD_LOG_FORMAT`).
  - If a CLI already owns `--log-format` for a domain setting (for example,
    PostgreSQL's `log_destination` in `pgconfigctl`), disambiguate the flag or
    keep logs on the CLI's native UX and record the exception.
- **Level filtering:** controlled via `RUST_LOG` using
  `EnvFilter::try_from_default_env()`. Default to `info`. Services with noisy
  dependencies may narrow specific targets in the fallback filter (for example,
  `info,sqlx::postgres::notice=warn`), while always letting `RUST_LOG` win.

### Output stream (`stdout` vs `stderr`)

| Process kind | Stream | Rationale |
| --- | --- | --- |
| Services, HTTP APIs, daemons, agents | `stdout` | Matches container runtimes, `systemd`, and log collectors |
| CLIs whose `stdout` carries command output | `stderr` | Keeps pipes, redirects, and machine-readable CLI output clean |

CLIs with interactive progress bars or TUI modes (such as `pg-probe`) may keep
their progress UI as the default and emit structured logs under `--verbose` or
when non-interactive, writing to `stderr`.

## JSON shape

Use flat top-level JSON objects (`flatten_event(true)`,
`with_current_span(false)`, `with_span_list(false)`). Do not wrap event fields
inside a nested `fields` object or emit redundant span arrays.

### Base fields (every event)

Emitted automatically by `tracing-subscriber`:

| Field | Type | Description |
| --- | --- | --- |
| `timestamp` | string (RFC 3339 UTC) | Event timestamp |
| `level` | string | Uppercase severity: `ERROR`, `WARN`, `INFO`, `DEBUG`, `TRACE` |
| `target` | string | Rust module path (e.g. `blue_storage::http`) |
| `message` | string | Short, static, lowercase event description. Put dynamic values in structured fields, never interpolated into `message` |

### OpenTelemetry semantic fields

Use OpenTelemetry dotted attribute names for cross-cutting metadata and
request logs:

| Field | Type | Scope | Description |
| --- | --- | --- | --- |
| `service.name` | string | Service / HTTP events | Logical service name (e.g. `blue-storage`, `pgconfig-server`) |
| `trace_id` | string | Request-scoped events | 32-char lowercase hex W3C trace ID |
| `span_id` | string | Request-scoped events | 16-char lowercase hex W3C span ID |
| `http.request.method` | string | HTTP requests | HTTP verb (`GET`, `PUT`, `POST`, `DELETE`, `HEAD`) |
| `http.response.status_code` | integer | HTTP requests | HTTP status code (`200`, `204`, `404`, `500`) |
| `url.path` | string | HTTP requests | Request path **without** query string |
| `http.response.body.size` | integer | HTTP requests | Response payload bytes sent |
| `duration_ms` | number | Timed operations | Elapsed time in milliseconds, rounded to 3 decimal places |
| `error` | string | Failure events | Display-formatted error (`error = %err`) |

> **Note on `severity_text`:** `tracing-subscriber` already emits `level` as
> uppercase severity (`INFO`, `WARN`, `ERROR`). Log collectors should map
> `level` to OTel `SeverityText`. Only emit an explicit `severity_text` field
> if a downstream consumer requires the literal key, and if you do, emit it
> consistently rather than only on a subset of events.

### Domain attributes

Namespace service-specific fields with `<domain>.<attribute>` in `snake_case`:

- Storage / S3: `s3.operation`, `s3.bucket`, `s3.key`
- PostgreSQL / fleet: `pg.cluster`, `pg.database`, `pg.node`
- Agents / provisioning: `opamp.agent_id`, `host.name`

### Examples

**JSON (`--log-format=json`, default):**

```json
{"timestamp":"2026-11-30T05:01:48.124912Z","level":"INFO","message":"s3 request completed","service.name":"blue-storage","trace_id":"4bf92f3577b34da6a3ce929d0e0e4736","span_id":"a1b2c3d4e5f60708","http.request.method":"GET","http.response.status_code":200,"url.path":"/logs-b/obj.bin","s3.operation":"get","s3.bucket":"logs-b","s3.key":"obj.bin","duration_ms":1.428,"http.response.body.size":131195,"target":"blue_storage::http"}
```

**Pretty (`--log-format=pretty`):**

```text
2026-11-30T05:01:48.124912Z  INFO blue_storage::http: s3 request completed service.name="blue-storage" trace_id=4bf92f3577b34da6a3ce929d0e0e4736 span_id=a1b2c3d4e5f60708 http.request.method=GET http.response.status_code=200 url.path=/logs-b/obj.bin s3.operation=get s3.bucket=logs-b s3.key=obj.bin duration_ms=1.428 http.response.body.size=131195
```

## Trace correlation

HTTP services participate in W3C Trace Context (`traceparent` version `00`):

- **Incoming `traceparent`:** parse and strictly validate
  `00-<trace_id>-<parent_id>-<trace_flags>`:
  - version must be `"00"`
  - `trace_id` must be 32 lowercase hex characters and not all zeros
  - `parent_id` must be 16 lowercase hex characters and not all zeros
  - `trace_flags` must be 2 lowercase hex characters
  - no extra `-`-delimited segments
- **Propagation:** if valid, keep the incoming `trace_id` and `trace_flags` and
  generate a fresh non-zero 64-bit `span_id`. If missing or invalid, generate a
  fresh non-zero 128-bit `trace_id` and 64-bit `span_id` with
  `trace_flags = "01"`.
- **Response headers:** echo `traceparent` (carrying the server's new
  `span_id`) and `x-request-id` (UUID v4) on every HTTP response.

## Levels and signal hygiene

| Level | When to use | HTTP status mapping |
| --- | --- | --- |
| `ERROR` | Operator-actionable failures: data corruption, fatal I/O, startup bind/open failure, unhandled internal errors | `5xx` |
| `WARN` | Degraded conditions or client errors worth counting: rejected requests, transient accept errors with backoff, recovery quarantine | `4xx` |
| `INFO` | Lifecycle milestones (startup configuration, graceful shutdown, recovery summary) and normal request completion | `2xx`, `3xx` |
| `DEBUG` | High-volume or expected transport noise: benign client disconnects, idle keep-alive timeouts, connection-limit closes | — |
| `TRACE` | Wire-level or frame-level diagnostics, never enabled by default | — |

### Hygiene rules

- **One completion log per HTTP request.** Do not log both "request started"
  and "request finished" at `INFO`.
- **Streaming responses defer logging until completion or drop.** Record
  `duration_ms` and `http.response.body.size` when the stream ends or is
  dropped so latency and byte counts reflect the full transfer.
- **Downgrade benign disconnects to `DEBUG`.** Client-side resets, EOFs, broken
  pipes, aborted connections, canceled requests, and idle header timeouts are
  normal network behavior, not server errors. Never log them at `ERROR`.

## Privacy and redaction

Logs are treated as low-trust operational telemetry and may be shipped to shared
collectors or pasted into issue trackers.

- **Never log secrets:** passwords, API tokens, bearer/session cookies,
  `Authorization` headers, passkey payloads, signing keys, or database
  credentials.
- **Never log raw query strings:** log `url.path`, not `url.query` (query
  parameters often carry presigned signatures, tokens, or user identifiers).
- **Never log request/response bodies or raw SQL bind values** at `INFO`,
  `WARN`, or `ERROR`.
- **Sanitize DSNs and URLs in error paths:** strip embedded credentials before
  formatting connection errors.

## Rust reference implementation

### Dependencies

```toml
clap = { version = "4", features = ["derive", "env"] }
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter", "json"] }
uuid = { version = "1", features = ["v4"] }
```

### Subscriber setup

Separate `make_subscriber` (injectable writer + filter) from `init_logging` so
integration tests can capture log output in memory without mutating global
state:

```rust
use clap::ValueEnum;
use tracing::Subscriber;
use tracing_subscriber::EnvFilter;
use tracing_subscriber::fmt::MakeWriter;

#[derive(Debug, Clone, Copy, PartialEq, Eq, ValueEnum)]
pub enum LogFormat {
    Json,
    Pretty,
}

impl LogFormat {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Json => "json",
            Self::Pretty => "pretty",
        }
    }
}

pub fn make_subscriber<W>(
    format: LogFormat,
    filter: EnvFilter,
    writer: W,
) -> Box<dyn Subscriber + Send + Sync>
where
    W: for<'writer> MakeWriter<'writer> + Send + Sync + 'static,
{
    match format {
        LogFormat::Json => Box::new(
            tracing_subscriber::fmt()
                .with_env_filter(filter)
                .with_writer(writer)
                .json()
                .flatten_event(true)
                .with_current_span(false)
                .with_span_list(false)
                .finish(),
        ),
        LogFormat::Pretty => Box::new(
            tracing_subscriber::fmt()
                .with_env_filter(filter)
                .with_writer(writer)
                .finish(),
        ),
    }
}

pub fn init_logging(format: LogFormat) {
    let filter = EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info"));
    let subscriber = make_subscriber(format, filter, std::io::stdout);
    let _ = tracing::subscriber::set_global_default(subscriber);
}
```

> Use `std::io::stderr` in `init_logging` for CLIs whose `stdout` carries
> command output.

### Verification checklist

Every service adopting this pattern should test:

1. `traceparent` parsing accepts valid v00 headers and rejects wrong versions,
   uppercase hex, all-zero IDs, and malformed values.
2. JSON mode emits valid NDJSON containing the required OTel fields and
   propagates or generates `traceparent` / `x-request-id`.
3. Benign client disconnects log at `DEBUG`, never `ERROR`.
4. The binary defaults to `json` and switches to non-JSON human-readable output
   when passed `--log-format=pretty` (or `<APP>_LOG_FORMAT=pretty`).

## Not covered yet

This standard does not yet specify OTLP push export, distributed tracing spans
across database/RPC calls, log sampling, or non-Rust logger configurations.
Projects that need them decide locally and record the decision in their ADRs.
Rule 4 governs when they graduate into this standard.

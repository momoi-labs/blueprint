"use client";

import * as React from "react";
import { clsx as cn } from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button.js";

const defaultLabels = {
  elapsed: "Elapsed", remaining: "Remaining", next: "Next slide", end: "End of deck",
  notes: "Notes", previous: "Previous", advance: "Next",
};

export type PresenterViewProps = Omit<React.ComponentProps<"div">, "children"> & {
  current: React.ReactNode;
  next?: React.ReactNode;
  notes?: React.ReactNode;
  position?: React.ReactNode;
  startedAt?: Date | number;
  endsAt?: Date | number;
  onPrevious?: () => void;
  onNext?: () => void;
  labels?: Partial<typeof defaultLabels>;
};

function formatClock(ms: number) {
  const total = Math.floor(Math.abs(ms) / 1000);
  const [h, m, s] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  const text = (h > 0 ? [h, m, s] : [m, s]).map(part => String(part).padStart(2, "0")).join(":");
  return ms < 0 ? `-${text}` : text;
}

function duration(ms: number) {
  const total = Math.floor(Math.abs(ms) / 1000);
  return `PT${Math.floor(total / 3600)}H${Math.floor(total / 60) % 60}M${total % 60}S`;
}

function PresenterView({ className, current, next, notes, position, startedAt, endsAt, onPrevious, onNext, labels, ...props }: PresenterViewProps) {
  const text = { ...defaultLabels, ...labels };
  const [clock, setClock] = React.useState<{ start: number; now: number } | null>(null);
  React.useEffect(() => {
    const start = Date.now();
    const tick = () => setClock({ start, now: Date.now() });
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const elapsed = clock ? Math.max(0, clock.now - (startedAt != null ? +startedAt : clock.start)) : 0;
  const remaining = clock && endsAt != null ? +endsAt - clock.now : null;

  return (
    <div data-slot="presenter-view" className={cn("presenter-view", className)} {...props}>
      <div className="presenter-view-bar">
        <div className="presenter-view-timers">
          <p className="presenter-view-timer">
            <span className="presenter-view-label">{text.elapsed}</span>
            <time className="presenter-view-clock" role="timer" dateTime={duration(elapsed)}>{formatClock(elapsed)}</time>
          </p>
          {endsAt != null && (
            <p className="presenter-view-timer">
              <span className="presenter-view-label">{text.remaining}</span>
              <time className="presenter-view-clock" role="timer" dateTime={remaining != null ? duration(remaining) : undefined}
                data-overrun={remaining != null && remaining < 0 ? "" : undefined}>{remaining != null ? formatClock(remaining) : "--:--"}</time>
            </p>
          )}
        </div>
        <div className="presenter-view-controls">
          <Button onClick={onPrevious} disabled={!onPrevious}><ChevronLeft aria-hidden="true" />{text.previous}</Button>
          {position != null && <span className="presenter-view-position">{position}</span>}
          <Button variant="primary" onClick={onNext} disabled={!onNext}>{text.advance}<ChevronRight aria-hidden="true" /></Button>
        </div>
      </div>
      <div className="presenter-view-current">{current}</div>
      <div className="presenter-view-next">
        <p className="presenter-view-label">{text.next}</p>
        {next ?? <div className="presenter-view-end">{text.end}</div>}
      </div>
      {notes != null && (
        <section className="presenter-view-notes" aria-label={text.notes}>
          <p className="presenter-view-label" aria-hidden="true">{text.notes}</p>
          {typeof notes === "string" ? <p>{notes}</p> : notes}
        </section>
      )}
    </div>
  );
}

export { PresenterView };

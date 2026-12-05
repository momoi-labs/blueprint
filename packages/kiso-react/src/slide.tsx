import * as React from "react";
import { clsx as cn } from "clsx";

export type SlideLayout =
  | "title" | "section" | "statement" | "bullets" | "code" | "terminal"
  | "split" | "cards" | "steps" | "stats" | "lab" | "recap" | "image" | "media" | "gallery";

export type SlideProps = Omit<React.ComponentProps<"section">, "title"> & {
  layout?: SlideLayout;
  step?: number | "all";
  fit?: "width" | "fill";
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  subline?: React.ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  deck?: React.ReactNode;
  number?: number;
  total?: number;
};

const pad = (value: number) => String(value).padStart(2, "0");

function Slide({ className, layout, step, fit = "width", eyebrow, title, subline, titleAs: Title = "h2",
  deck, number, total, children, ...props }: SlideProps) {
  const count = number != null ? (total != null ? `${pad(number)} / ${pad(total)}` : pad(number)) : null;
  return (
    <section data-slot="slide" aria-roledescription="slide" data-layout={layout} data-step-current={step}
      data-fit={fit === "fill" ? "fill" : undefined} className={cn("slide", className)} {...props}>
      <div className="slide-canvas">
        {(eyebrow != null || title != null || subline != null) && (
          <div className="site-heading">
            {eyebrow != null && <p className="site-heading-eyebrow">{eyebrow}</p>}
            {title != null && <Title className="site-heading-title">{title}</Title>}
            {subline != null && <p className="site-heading-description">{subline}</p>}
          </div>
        )}
        {children != null && <div className="slide-body">{children}</div>}
        {(deck != null || count != null) && (
          <footer className="slide-footer">
            <span>{deck}</span>
            {count != null && <span>{count}</span>}
          </footer>
        )}
      </div>
    </section>
  );
}

export { Slide };

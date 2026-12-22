import { Fragment, type HTMLAttributes, type ReactNode } from "react";
import { clsx as cn } from "clsx";

export type KbdProps = HTMLAttributes<HTMLElement>;

export function Kbd({ className, ...props }: KbdProps) {
  return <kbd data-slot="kbd" className={cn("kbd", className)} {...props} />;
}

export type KbdGroupProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  keys: readonly ReactNode[];
  separator?: ReactNode;
};

export function KbdGroup({ keys, separator = "+", className, ...props }: KbdGroupProps) {
  return <span data-slot="kbd-group" className={cn("kbd-group", className)} {...props}>
    {keys.map((key, i) => <Fragment key={i}>
      {i > 0 && separator != null && <span className="kbd-group-separator" aria-hidden="true">{separator}</span>}
      <Kbd>{key}</Kbd>
    </Fragment>)}
  </span>;
}

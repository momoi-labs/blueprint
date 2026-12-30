import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export type DemoChoiceProps = {
  label: string;
  kind?: "border" | "corner" | "marks" | "shadow" | "size" | "strength";
  /** Unset means "follow the panels around it", offered when `inherit` is on. */
  value: string | undefined;
  options: readonly (readonly [string, string])[];
  onChange: (value: string | undefined) => void;
  inherit?: boolean;
  disabled?: boolean;
  unavailable?: readonly string[];
  with?: { border?: string; corner?: string; marks?: string; shadow?: string; background?: string };
};

export const DemoPairingContext = createContext<(choice: DemoChoiceProps) => readonly string[]>(() => []);

export const DemoOptionsContext = createContext<{
  options: DemoOptions;
  setOptions: (scope: string, patch: Record<string, string | undefined>) => void;
  look?: { cornerStyle: string; cornerSize: string };
} | null>(null);

/** Each demo's chosen options by scope, unset ones left out. */
export type DemoOptions = Record<string, Record<string, string>>;

// A demo's options. In the gallery they live with the appearance settings,
// so Share copies them and a pasted or linked look sets them; elsewhere they
// are the demo's own state. Unset values fall back to `initial`.
export function useDemoOptions<T extends Record<string, string | undefined>>(scope: string, initial: T) {
  const settings = useContext(DemoOptionsContext);
  const [local, setLocal] = useState<Partial<T>>({});
  const shared = settings?.setOptions;
  const values = { ...initial, ...(shared ? settings.options[scope] : local) } as T;
  const set = useCallback((patch: Partial<T>) => {
    if (shared) shared(scope, patch);
    else setLocal(current => ({ ...current, ...patch }));
  }, [shared, scope]);
  return [values, set] as const;
}

export function useDrawn(selector: string, attribute: string) {
  const demo = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    const element = demo.current!.querySelector(selector)!;
    const read = () => setValue(element.getAttribute(attribute));
    const observer = new MutationObserver(read);
    observer.observe(element, { attributeFilter: [attribute] });
    read();
    return () => observer.disconnect();
  }, [selector, attribute]);
  return [demo, value] as const;
}

const inherit = "inherit";

export function DemoChoice(props: DemoChoiceProps) {
  const { label, value, options, onChange } = props;
  const [focused, setFocused] = useState(false);
  const unavailable = [...useContext(DemoPairingContext)(props), ...props.unavailable ?? []];
  const restorable = props.inherit && value !== undefined;
  const disabled = !focused && (props.disabled || !restorable && options.every(([option]) => unavailable.includes(option)));
  return (
    <label className="field">{label}
      <select className="select" value={value ?? inherit} disabled={disabled} onFocus={() => setFocused(true)} onBlur={(event) => setFocused(document.activeElement === event.target)}
        onChange={(event) => { if (!props.disabled) onChange(event.target.value === inherit ? undefined : event.target.value); }}>
        {props.inherit && <option value={inherit} disabled={props.disabled}>Pane defaults</option>}
        {options.map(([option, name]) => <option key={option} value={option} disabled={props.disabled || unavailable.includes(option)}>{name}</option>)}
      </select>
    </label>
  );
}

type DemoOptionBarProps = { title: string; children: ReactNode };

export function DemoOptionBar({ title, children }: DemoOptionBarProps) {
  return <div className="demo-settings-inline demo-control-bar" role="group" aria-label={`${title} options`}>{children}</div>;
}

export const DemoSettings = DemoOptionBar;

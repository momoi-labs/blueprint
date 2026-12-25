"use client";

import { Children, Fragment, useId, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { clsx as cn } from "clsx";
import { ChevronRight } from "lucide-react";
import { DialogContent } from "./dialog.js";
import { Navigation, NavigationItem, NavigationLink, NavigationList } from "./navigation.js";
import { PanelShadow } from "./panel-shadow.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Separator } from "./separator.js";
import { Pane, Split, Splitter } from "./split.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table.js";

export type SettingsHeadingLevel = "h2" | "h3" | "h4";

export type SettingsNavItem = { id: string; title: ReactNode; href?: string };

export type SettingsNavSection = {
  id: string;
  title: string;
  icon?: ReactNode;
  badge?: ReactNode;
  href?: string;
  items?: readonly SettingsNavItem[];
};

type SettingsLayoutBase = Omit<ComponentProps<"div">, "children"> & { children?: ReactNode };

export type SettingsSplitLayoutProps = SettingsLayoutBase & { variant?: "split" };

export type SettingsSidebarLayoutProps = SettingsLayoutBase & {
  variant: "sidebar";
  sections: readonly SettingsNavSection[];
  activeSection: string;
  onSectionChange?: (id: string) => void;
  onItemSelect?: (sectionId: string, itemId: string) => void;
  navLabel?: string;
  selectLabel?: string;
};

export type SettingsTableLayoutProps = SettingsLayoutBase & {
  variant: "table";
  filter?: ReactNode;
  aside?: ReactNode;
  asideOpen?: boolean;
  mainDefaultSize?: number;
  mainMinSize?: number;
  mainMaxSize?: number;
  splitterLabel?: string;
  onMainSizeChange?: (size: number) => void;
};

export type SettingsLayoutProps = SettingsSplitLayoutProps | SettingsSidebarLayoutProps | SettingsTableLayoutProps;

export type SettingsSplitProps = Omit<SettingsSplitLayoutProps, "variant">;

export function SettingsLayout(props: SettingsLayoutProps) {
  if (props.variant === "sidebar") return <SettingsSidebarLayout {...props} />;
  if (props.variant === "table") return <SettingsTableLayout {...props} />;
  const { variant: _variant, className, children, ...rest } = props;
  return (
    <div data-slot="settings-layout" data-variant="split" className={cn("settings-layout settings-split", className)} {...rest}>
      {children}
    </div>
  );
}

export function SettingsSplit(props: SettingsSplitProps) {
  return <SettingsLayout {...props} variant="split" />;
}

export type SettingsDialogContentProps = ComponentProps<typeof DialogContent>;

export function SettingsDialogContent({ className, ...props }: SettingsDialogContentProps) {
  return <DialogContent className={cn("settings-dialog", className)} {...props} />;
}

function hasNode(node: ReactNode) {
  return Children.toArray(node).some(child => child !== "");
}

function navigateTo(target: string) {
  if (typeof window === "undefined") return;
  if (target.startsWith("#")) window.location.hash = target;
  else window.location.assign(target);
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function selectOnPlainClick(event: MouseEvent<HTMLAnchorElement>, select: (() => void) | undefined) {
  if (!select || !isPlainClick(event)) return;
  event.preventDefault();
  select();
}

function SettingsSidebarLayout({
  variant: _variant, className, children, sections, activeSection, onSectionChange, onItemSelect,
  navLabel = "Settings", selectLabel = "Settings section", ...rest
}: SettingsSidebarLayoutProps) {
  return (
    <div data-slot="settings-layout" data-variant="sidebar" className={cn("settings-layout", className)} {...rest}>
      <div className="settings-sidebar-grid">
        <Navigation aria-label={navLabel} className="settings-sidebar-nav">
          <NavigationList>
            {sections.map(section => {
              const active = section.id === activeSection;
              return (
                <NavigationItem key={section.id}>
                  <NavigationLink href={section.href ?? `#${section.id}`} active={active}
                    className="settings-sidebar-link" onClick={event => selectOnPlainClick(event, onSectionChange && (() => onSectionChange(section.id)))}>
                    {section.icon && <span className="settings-sidebar-icon" aria-hidden="true">{section.icon}</span>}
                    <span className="settings-sidebar-title">{section.title}</span>
                    {hasNode(section.badge) && <span className="settings-sidebar-badge">{section.badge}</span>}
                  </NavigationLink>
                  {active && section.items && section.items.length > 0 && (
                    <NavigationList className="settings-sidebar-subnav">
                      {section.items.map(item => (
                        <NavigationItem key={item.id}>
                          <NavigationLink href={item.href ?? `#${item.id}`} className="settings-sidebar-sublink"
                            onClick={event => selectOnPlainClick(event, onItemSelect && (() => onItemSelect(section.id, item.id)))}>
                            {item.title}
                          </NavigationLink>
                        </NavigationItem>
                      ))}
                    </NavigationList>
                  )}
                </NavigationItem>
              );
            })}
          </NavigationList>
        </Navigation>
        <div className="settings-sidebar-select">
          <Select value={activeSection} onValueChange={value => {
            if (onSectionChange) return onSectionChange(value);
            const section = sections.find(candidate => candidate.id === value);
            if (section) navigateTo(section.href ?? `#${section.id}`);
          }}>
            <SelectTrigger aria-label={selectLabel}><SelectValue /></SelectTrigger>
            <SelectContent>
              {sections.map(section => <SelectItem key={section.id} value={section.id}>{section.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="settings-sidebar-content">{children}</div>
      </div>
    </div>
  );
}

function SettingsTableLayout({
  variant: _variant, className, children, filter, aside, asideOpen = false, mainDefaultSize = 68,
  mainMinSize = 40, mainMaxSize = 80, splitterLabel = "Resize preview", onMainSizeChange, ...rest
}: SettingsTableLayoutProps) {
  return (
    <div data-slot="settings-layout" data-variant="table" className={cn("settings-layout", className)} {...rest}>
      {filter}
      {!hasNode(aside) ? (
        <div className="settings-table-main">{children}</div>
      ) : (
        <Split className="settings-table-split" data-aside-open={asideOpen ? "true" : "false"}>
          <Pane className="settings-table-main">{children}</Pane>
          <Splitter hidden={!asideOpen} defaultSize={mainDefaultSize} min={mainMinSize} max={mainMaxSize}
            aria-label={splitterLabel} onSizeChange={onMainSizeChange} />
          <Pane className="settings-table-aside" hidden={!asideOpen}>{aside}</Pane>
        </Split>
      )}
    </div>
  );
}

export type SettingsSectionProps = Omit<ComponentProps<"section">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  reserveMeta?: boolean;
  headingLevel?: SettingsHeadingLevel;
  framed?: boolean;
  note?: ReactNode;
};

export function SettingsSection({
  title, description, meta, reserveMeta = true, headingLevel = "h3", framed = true, note, className, children, ...props
}: SettingsSectionProps) {
  const titleId = useId();
  const Heading = headingLevel;
  return (
    <section data-slot="settings-section" aria-labelledby={titleId} className={cn("settings-section", className)} {...props}>
      <div className="settings-section-aside">
        <Heading id={titleId} className="settings-section-title">{title}</Heading>
        {description && <p className="settings-section-description">{description}</p>}
        {(reserveMeta || hasNode(meta)) && <div className="settings-section-meta">{meta}</div>}
      </div>
      {framed ? <SettingsGroup>{children}</SettingsGroup> : <div className="settings-section-body">{children}</div>}
      {note && <p className="settings-section-note">{note}</p>}
    </section>
  );
}

export type SettingsGroupProps = ComponentProps<"div">;

export function SettingsGroup({ className, children, ...props }: SettingsGroupProps) {
  return (
    <div data-slot="settings-group" className={cn("card settings-group", className)} {...props}>
      <PanelShadow />
      {children}
    </div>
  );
}

export type SettingsRowIds = { titleId: string; descriptionId?: string };

export type SettingsRowProps = Omit<ComponentProps<"div">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  note?: ReactNode;
  origin?: ReactNode;
  badges?: ReactNode;
  control?: ReactNode | ((ids: SettingsRowIds) => ReactNode);
  actions?: ReactNode;
  controlLayout?: "inline" | "stack";
  active?: boolean;
  whenInactive?: "disable" | "hide";
  footer?: ReactNode;
};

export function SettingsRow({
  title, description, note, origin, badges, control, actions, controlLayout = "inline", active = true,
  whenInactive = "disable", footer, className, children, ...props
}: SettingsRowProps) {
  const baseId = useId();
  const ids: SettingsRowIds = { titleId: `${baseId}-title`, descriptionId: description ? `${baseId}-description` : undefined };
  const isHidden = !active && whenInactive === "hide";
  const isDisabled = !active && whenInactive === "disable";
  const hasChildren = hasNode(children);
  const hasFooter = hasNode(footer);
  const hasBody = hasChildren || hasFooter;
  const renderedControl = typeof control === "function" ? control(ids) : control;
  return (
    <div data-slot="settings-row" data-control-layout={controlLayout} data-has-actions={actions ? "true" : undefined}
      data-has-origin={hasNode(origin) ? "true" : undefined}
      className={cn("settings-row", className)} {...props}>
      <div className="settings-row-main">
        <div className="settings-row-text">
          <div className="settings-row-title-line">
            <span id={ids.titleId} className="settings-row-title">{title}</span>
            {badges && <span className="settings-row-badges">{badges}</span>}
          </div>
          {description && <p id={ids.descriptionId} className="settings-row-description">{description}</p>}
          {note && <p className="settings-row-note">{note}</p>}
          {hasNode(origin) && <div className="settings-row-origin">{origin}</div>}
        </div>
        {(renderedControl || actions) && (
          <div className="settings-row-right">
            {renderedControl && <div className="settings-row-control">{renderedControl}</div>}
            {actions && <div className="settings-row-actions">{actions}</div>}
          </div>
        )}
      </div>
      {hasBody && (
        <div className="settings-row-body" hidden={isHidden} data-inactive={isDisabled ? "disabled" : undefined}>
          {hasChildren && (
            <fieldset className="settings-row-fieldset" disabled={isDisabled} inert={isDisabled || undefined} aria-labelledby={ids.titleId}>
              {children}
            </fieldset>
          )}
          {hasFooter && <div className="settings-row-footer">{footer}</div>}
        </div>
      )}
    </div>
  );
}

export type SettingsOriginActionProps = ComponentProps<"button">;

export function SettingsOriginAction({ className, type = "button", ...props }: SettingsOriginActionProps) {
  return <button data-slot="settings-origin-action" type={type} className={cn("btn btn-link settings-origin-action", className)} {...props} />;
}

export type SettingsRowActionsProps = ComponentProps<"div"> & { status?: ReactNode };

export function SettingsRowActions({ status, className, children, ...props }: SettingsRowActionsProps) {
  return (
    <div data-slot="settings-row-actions" className={cn("settings-actions", className)} {...props}>
      <span className="settings-actions-status" role="status">{status}</span>
      <div className="settings-actions-buttons">{children}</div>
    </div>
  );
}

export type SettingsSwitchLabelProps = Omit<ComponentProps<"span">, "children"> & {
  checked: boolean;
  onLabel: ReactNode;
  offLabel: ReactNode;
};

export function SettingsSwitchLabel({ checked, onLabel, offLabel, className, ...props }: SettingsSwitchLabelProps) {
  return (
    <span data-slot="settings-switch-label" className={cn("settings-switch-label", className)} {...props}>
      <span data-active={checked ? "true" : "false"} aria-hidden={checked ? undefined : "true"}>{onLabel}</span>
      <span data-active={checked ? "false" : "true"} aria-hidden={checked ? "true" : undefined}>{offLabel}</span>
    </span>
  );
}

export type SettingsFilterBarProps = ComponentProps<"div">;

export function SettingsFilterBar({ className, ...props }: SettingsFilterBarProps) {
  return <div data-slot="settings-filter-bar" role="search" className={cn("settings-filter-bar", className)} {...props} />;
}

export type SettingsTableSectionProps = Omit<ComponentProps<"section">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  headingLevel?: SettingsHeadingLevel;
  columns?: readonly ReactNode[];
};

export function SettingsTableSection({
  title, description, headingLevel = "h3", columns, className, children, ...props
}: SettingsTableSectionProps) {
  const titleId = useId();
  const Heading = headingLevel;
  return (
    <section data-slot="settings-table-section" aria-labelledby={titleId} className={cn("settings-table-section", className)} {...props}>
      <Separator className="settings-table-separator" />
      <div className="settings-table-heading">
        <Heading id={titleId} className="settings-section-title">{title}</Heading>
        {description && <p className="settings-section-description">{description}</p>}
      </div>
      <Table density="compact" aria-labelledby={titleId}>
        {columns && (
          <TableHeader>
            <TableRow>{columns.map((column, index) => <TableHead key={index}>{column}</TableHead>)}</TableRow>
          </TableHeader>
        )}
        <TableBody>{children}</TableBody>
      </Table>
    </section>
  );
}

export type SettingsTableRowProps = Omit<ComponentProps<"tr">, "children"> & {
  name: ReactNode;
  cells?: readonly ReactNode[];
  detail: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  colSpan?: number;
};

export function SettingsTableRow({
  name, cells = [], detail, open, defaultOpen = false, onOpenChange, colSpan, className, ...props
}: SettingsTableRowProps) {
  const detailId = useId();
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const isOpen = open ?? uncontrolled;
  function toggle() {
    if (open === undefined) setUncontrolled(!isOpen);
    onOpenChange?.(!isOpen);
  }
  return (
    <Fragment>
      <TableRow data-slot="settings-table-row" data-open={isOpen ? "true" : "false"} className={cn("settings-table-row", className)} {...props}>
        <TableCell>
          <button type="button" className="settings-table-toggle" aria-expanded={isOpen} aria-controls={detailId} onClick={toggle}>
            <ChevronRight className="icon icon-sm settings-table-chevron" aria-hidden="true" />
            <span>{name}</span>
          </button>
        </TableCell>
        {cells.map((cell, index) => <TableCell key={index}>{cell}</TableCell>)}
      </TableRow>
      <TableRow id={detailId} className="settings-table-detail" hidden={!isOpen}>
        <TableCell colSpan={colSpan ?? cells.length + 1}>{detail}</TableCell>
      </TableRow>
    </Fragment>
  );
}

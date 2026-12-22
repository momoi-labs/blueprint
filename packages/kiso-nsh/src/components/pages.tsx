import { cleanup, keymap, reduceMotion, Scroll, signal, Text, View, type JSX } from "nsh";
import {
  AlertDialog as NativeAlertDialog,
  Button as BaseButton,
  Collapsible as BaseCollapsible,
  Command as BaseCommand,
  Link as BaseLink,
  type CommandItem,
} from "nsh/base";
import { Icon, type KisoIconName } from "../icons";
import { pagePaddingClass } from "../platform";
import { Badge, StatusBadge, type StatusTone } from "./badge";
import { Button } from "./button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Separator } from "./card";
import { EmptyState, Skeleton } from "./data";
import { Form, FormActions, Search } from "./forms";
import { kisoAppearance } from "./appearance";
import { PageHeader, type StepState } from "./navigation";
import { Dialog, Popover } from "./overlay";
import { Tabs, type TabItem } from "./tabs";

export interface PageActionProps {
  label: string;
  icon?: KisoIconName;
  variant?: "primary" | "default" | "danger";
  onPress: () => void;
  hidden?: boolean;
}

/** Primary page-scoped action button (hidden rather than disabled per Kiso standard). */
export function PageAction(props: PageActionProps) {
  if (props.hidden) return null;
  return <Button label={props.label} icon={props.icon} variant={props.variant ?? "primary"} onPress={props.onPress} />;
}

export interface ListPageProps {
  title: string;
  subtitle?: string;
  action?: JSX.Element;
  filters?: JSX.Element;
  count?: string;
  loading?: boolean;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  children?: JSX.Element;
  class?: string;
}

/** Standard Kiso console list screen composing `PageHeader`, filters, count, loading, empty, and table. */
export function ListPage(props: ListPageProps) {
  return (
    <Scroll class={`flex-1 ${props.class ?? ""}`.trim()}>
      <View class={`${pagePaddingClass()} gap-4 w-full`}>
        <PageHeader title={props.title} subtitle={props.subtitle} actions={props.action} />
        {props.filters || props.count ? (
          <View class="flex-row flex-wrap items-center justify-between gap-3">
            <View class="flex-1 min-w-[200px]">{props.filters}</View>
            {props.count ? <Text class="text-xs text-muted-foreground tabular-nums">{props.count}</Text> : null}
          </View>
        ) : null}
        {props.loading ? (
          <Card>
            <CardContent>
              <Skeleton height={20} width="45%" />
              <Skeleton height={16} />
              <Skeleton height={16} width="80%" />
            </CardContent>
          </Card>
        ) : props.empty ? (
          <Card>
            <EmptyState title={props.emptyTitle ?? "Nothing here yet"} description={props.emptyDescription} />
          </Card>
        ) : (
          props.children
        )}
      </View>
    </Scroll>
  );
}

export interface DetailPageProps {
  title: string;
  subtitle?: string;
  action?: JSX.Element;
  lifecycle?: JSX.Element;
  tabs?: readonly TabItem[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  children?: JSX.Element;
  class?: string;
}

/** Standard Kiso console detail screen composing `PageHeader`, optional lifecycle row, and framed card tabs. */
export function DetailPage(props: DetailPageProps) {
  return (
    <Scroll class={`flex-1 ${props.class ?? ""}`.trim()}>
      <View class={`${pagePaddingClass()} gap-4 w-full`}>
        <PageHeader title={props.title} subtitle={props.subtitle} actions={props.action} />
        {props.lifecycle}
        {props.tabs?.length && props.onTabChange ? (
          <Card>
            <View class="pt-1">
              <Tabs
                items={props.tabs}
                value={props.activeTab ?? props.tabs[0].id}
                onChange={props.onTabChange}
                class="gap-0"
              >
                <View class="p-4">{props.children}</View>
              </Tabs>
            </View>
          </Card>
        ) : (
          props.children
        )}
      </View>
    </Scroll>
  );
}

export interface FormPageProps {
  title: string;
  subtitle?: string;
  submitLabel?: string;
  cancelLabel?: string;
  onSubmit?: () => void;
  onCancel?: () => void;
  submitting?: boolean;
  feedback?: string | null;
  children?: JSX.Element;
  class?: string;
}

/** Standard Kiso console create/edit screen with max-width 720px card and explicit `FormActions`. */
export function FormPage(props: FormPageProps) {
  return (
    <Scroll class={`flex-1 ${props.class ?? ""}`.trim()}>
      <View class={`${pagePaddingClass()} gap-4 max-w-[720px] w-full`}>
        <PageHeader title={props.title} subtitle={props.subtitle} />
        <Card>
          <CardContent>
            <Form>{props.children}</Form>
          </CardContent>
          <FormActions
            sticky
            feedback={props.feedback}
            secondary={
              props.onCancel ? (
                <Button label={props.cancelLabel ?? "Cancel"} variant="default" onPress={props.onCancel} />
              ) : undefined
            }
            primary={
              props.onSubmit ? (
                <Button
                  label={props.submitLabel ?? "Save"}
                  variant="primary"
                  busy={props.submitting}
                  disabled={props.submitting}
                  onPress={props.onSubmit}
                />
              ) : undefined
            }
          />
        </Card>
      </View>
    </Scroll>
  );
}

export interface LinkProps {
  href?: string;
  label?: string;
  children?: JSX.Element | string;
  disabled?: boolean;
  onPress?: () => void;
  class?: string;
}

/** Native link built on `nsh/base` `Link` styled with Kiso's `text-link`. */
export function Link(props: LinkProps) {
  return (
    <BaseLink
      href={props.href}
      disabled={props.disabled}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      class={`focus-visible:ring-2 focus-visible:ring-ring rounded-xs ${props.class ?? ""}`.trim()}
    >
      {typeof props.children === "string" || props.label ? (
        <Text class="text-sm text-link underline">{typeof props.children === "string" ? props.children : props.label}</Text>
      ) : (
        props.children
      )}
    </BaseLink>
  );
}

export function Header(props: { start?: JSX.Element; center?: JSX.Element; end?: JSX.Element; class?: string }) {
  return (
    <View class={`h-14 px-4 flex-row items-center gap-3 border-b border-border bg-surface ${props.class ?? ""}`.trim()}>
      {props.start}
      <View class="flex-1 flex-row items-center">{props.center}</View>
      <View class="flex-row items-center gap-2 shrink-0">{props.end}</View>
    </View>
  );
}

export function Sidebar(props: { header?: JSX.Element; footer?: JSX.Element; width?: number; children?: JSX.Element; class?: string }) {
  return (
    <View
      class={`h-full border-r border-sidebar-border bg-sidebar ${props.class ?? ""}`.trim()}
      style={{ width: props.width ?? 232 }}
    >
      {props.header ? <View class="border-b border-sidebar-border">{props.header}</View> : null}
      <View class="flex-1 min-h-0 p-2">{props.children}</View>
      {props.footer ? <View class="p-2 border-t border-sidebar-border">{props.footer}</View> : null}
    </View>
  );
}

export function Navigation(props: { accessibilityLabel?: string; children?: JSX.Element; class?: string }) {
  return (
    <View role="navigation" accessibilityLabel={props.accessibilityLabel ?? "Navigation"} class={`gap-1 ${props.class ?? ""}`.trim()}>
      {props.children}
    </View>
  );
}

export function TerminalIcon(props: { size?: number; class?: string }) {
  return <Icon name="terminal" size={props.size ?? 16} tone="foreground" class={props.class} />;
}

export interface ScopeItem {
  id: string;
  label: string;
  kind?: string;
  /** Optional section group heading (e.g. `"Organizations"`, `"Projects"`). */
  group?: string;
}

export interface ScopeSwitcherProps {
  scopes: readonly ScopeItem[];
  activeId: string;
  onSelect: (id: string) => void;
  searchable?: boolean;
  accessibilityLabel?: string;
  class?: string;
}

/** Searchable, grouped organization / project / resource scope switcher for console headers. */
export function ScopeSwitcher(props: ScopeSwitcherProps) {
  const open = signal(false);
  const query = signal("");
  const active = () => props.scopes.find((s) => s.id === props.activeId);
  const filtered = () => {
    const q = query().trim().toLowerCase();
    if (!q) return props.scopes;
    return props.scopes.filter(
      (s) => s.label.toLowerCase().includes(q) || (s.kind?.toLowerCase().includes(q) ?? false) || (s.group?.toLowerCase().includes(q) ?? false),
    );
  };
  return (
    <Popover
      open={open()}
      onOpenChange={(v) => {
        open.set(v);
        if (!v) query.set("");
      }}
      popupClass="w-[260px] p-1.5"
      trigger={
        <Button
          accessibilityLabel={props.accessibilityLabel ?? "Switch scope"}
          label={active()?.label ?? "Select scope"}
          trailingIcon="chevron-down"
          variant="default"
          size="sm"
          class={props.class}
        />
      }
    >
      <View class="gap-1.5">
        {props.searchable !== false && props.scopes.length > 4 ? (
          <Search value={query()} onChange={(v) => query.set(v)} placeholder="Filter scopes…" class="h-8" />
        ) : null}
        <View class="gap-0.5">
          {() => {
            const list = filtered();
            if (list.length === 0) {
              return <Text class="px-2 py-3 text-xs text-muted-foreground text-center">No matching scopes.</Text>;
            }
            return list.map((scope, idx) => {
              const prevGroup = idx > 0 ? list[idx - 1].group : undefined;
              const showGroup = scope.group && scope.group !== prevGroup;
              const isSelected = scope.id === props.activeId;
              return (
                <View class="gap-0.5">
                  {showGroup ? (
                    <Text class={`px-2 pb-0.5 text-[11px] font-semibold tracking-wider text-subtle-foreground ${idx > 0 ? "pt-2" : "pt-0.5"}`}>
                      {scope.group!.toUpperCase()}
                    </Text>
                  ) : null}
                  <BaseButton
                    role="option"
                    selected={isSelected}
                    accessibilityLabel={scope.label}
                    onPress={() => {
                      props.onSelect(scope.id);
                      open.set(false);
                      query.set("");
                    }}
                    class={`h-8 px-2 rounded-sm flex-row items-center justify-between gap-2 ${isSelected ? "bg-selected" : "hover:bg-muted"}`}
                  >
                    <View class="flex-row items-center gap-1.5 flex-1 min-w-0">
                      {isSelected ? <Icon name="check" size={13} tone="primary" /> : <View class="w-[13px]" />}
                      <Text class={`text-sm truncate ${isSelected ? "text-selected-foreground font-medium" : "text-popover-foreground"}`}>
                        {scope.label}
                      </Text>
                    </View>
                    {scope.kind ? <Badge tone="neutral">{scope.kind}</Badge> : null}
                  </BaseButton>
                </View>
              );
            });
          }}
        </View>
      </View>
    </Popover>
  );
}

export interface LifecycleProps {
  status: string;
  tone?: StatusTone;
  pulse?: boolean;
  actions?: JSX.Element;
  destructive?: JSX.Element;
  class?: string;
}

/** Detail-page lifecycle strip grouping resource status, verbs, and destructive action. */
export function Lifecycle(props: LifecycleProps) {
  return (
    <View class={`p-3 border border-border bg-card flex-row flex-wrap items-center justify-between gap-3 ${props.class ?? ""}`.trim()}>
      <StatusBadge tone={props.tone ?? "success"} pulse={props.pulse}>
        {props.status}
      </StatusBadge>
      <View class="flex-row items-center gap-2">
        {props.actions}
        {props.destructive}
      </View>
    </View>
  );
}

export interface SettingsRowProps {
  title: string;
  description?: string;
  control: JSX.Element;
  disabled?: boolean;
  class?: string;
}

/** Single key-setting row pairing label/description with a trailing control. */
export function SettingsRow(props: SettingsRowProps) {
  return (
    <View
      accessibilityState={props.disabled ? { disabled: true } : undefined}
      class={`py-3 flex-row items-center justify-between gap-4 border-b border-border last:border-b-0 ${props.disabled ? "opacity-40 pointer-events-none" : ""} ${props.class ?? ""}`.trim()}
    >
      <View class="flex-1 min-w-0 gap-0.5">
        <Text class="text-sm font-medium text-foreground">{props.title}</Text>
        {props.description ? <Text class="text-xs text-muted-foreground">{props.description}</Text> : null}
      </View>
      <View class="shrink-0">{props.control}</View>
    </View>
  );
}

export interface SettingsSectionProps {
  title: string;
  description?: string;
  note?: string;
  children?: JSX.Element;
  class?: string;
}

/** Grouped settings section matching Kiso's `Settings` layout contract. */
export function SettingsSection(props: SettingsSectionProps) {
  return <>{() => (kisoAppearance().visualStyle === "aresta" ? <ArestaSettingsSection {...props} /> : <CardSettingsSection {...props} />)}</>;
}

function ArestaSettingsSection(props: SettingsSectionProps) {
  return (
    <View class={`gap-1.5 ${props.class ?? ""}`.trim()}>
      <View class="px-2 gap-0.5">
        <Text class="text-sm font-bold text-foreground">{props.title}</Text>
        {props.description ? <Text class="text-xs text-muted-foreground">{props.description}</Text> : null}
      </View>
      <View class="rounded-[12px] border border-border bg-card px-4">{props.children}</View>
      {props.note ? <Text class="px-2 text-xs text-muted-foreground">{props.note}</Text> : null}
    </View>
  );
}

function CardSettingsSection(props: SettingsSectionProps) {
  return (
    <Card class={props.class}>
      <CardHeader>
        <CardTitle>{props.title}</CardTitle>
        {props.description ? <CardDescription>{props.description}</CardDescription> : null}
      </CardHeader>
      <CardContent class="py-1 gap-0">{props.children}</CardContent>
      {props.note ? <Text class="px-4 pb-3 text-xs text-muted-foreground">{props.note}</Text> : null}
    </Card>
  );
}

export interface StepListItem {
  id: string;
  label: string;
  state: StepState;
  duration?: string;
  output?: string;
}

/** Vertical list of run steps with state icon, timing, and collapsible output. */
export function StepList(props: { items: readonly StepListItem[]; class?: string }) {
  return (
    <View class={`border border-border bg-card ${props.class ?? ""}`.trim()}>
      {props.items.map((item) => (
        <View class="px-3 py-2 border-b border-border last:border-b-0 gap-1">
          <View class="flex-row items-center justify-between gap-2">
            <View class="flex-row items-center gap-2 flex-1 min-w-0">
              {item.state === "running" ? (
                <View class="relative w-4 h-4 items-center justify-center">
                  {!reduceMotion() ? (
                    <View class="absolute inset-0 rounded-full bg-success-surface animate-pulse" />
                  ) : null}
                  <View class="w-2 h-2 rounded-full bg-success" />
                </View>
              ) : (
                <Icon
                  name={item.state === "done" ? "circle-check" : item.state === "failed" ? "circle-x" : "circle-dashed"}
                  size={15}
                  tone={item.state === "done" ? "success" : item.state === "failed" ? "danger" : "muted"}
                />
              )}
              <Text class="text-sm font-medium text-foreground truncate">{item.label}</Text>
            </View>
            {item.duration ? <Text class="text-xs font-mono text-muted-foreground tabular-nums">{item.duration}</Text> : null}
          </View>
          {item.output ? <Text class="pl-6 text-xs font-mono text-muted-foreground">{item.output}</Text> : null}
        </View>
      ))}
    </View>
  );
}

export interface DisclosureProps {
  title: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
  class?: string;
}

/** Collapsible disclosure built on `nsh/base` `Collapsible`. */
export function Disclosure(props: DisclosureProps) {
  const internal = signal(props.defaultOpen ?? false);
  const isOpen = () => (props.open !== undefined ? props.open : internal());
  const toggle = () => {
    const next = !isOpen();
    internal.set(next);
    props.onOpenChange?.(next);
  };
  return (
    <BaseCollapsible
      open={isOpen()}
      reveal
      class={`border border-border bg-card rounded-(--radius-surface) overflow-hidden ${props.class ?? ""}`.trim()}
      content={<View class="px-3 pb-3 pt-2 border-t border-border">{props.children}</View>}
    >
      <BaseButton
        expanded={isOpen()}
        accessibilityLabel={props.title}
        onPress={toggle}
        class="h-10 px-3 flex-row items-center justify-between gap-2 hover:bg-muted"
      >
        <Text class="text-sm font-medium text-foreground">{props.title}</Text>
        <Icon name={isOpen() ? "chevron-up" : "chevron-down"} size={15} tone="muted" />
      </BaseButton>
    </BaseCollapsible>
  );
}

export interface AlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

/** Blocking confirmation dialog (declarative modal + native imperative `showNativeAlert`). */
export function AlertDialog(props: AlertDialogProps) {
  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      role="alertdialog"
      title={props.title}
      description={props.description}
      footer={
        <View class="flex-row gap-2">
          <Button label={props.cancelLabel ?? "Cancel"} variant="default" onPress={() => props.onOpenChange(false)} />
          <Button
            label={props.confirmLabel ?? "Confirm"}
            variant={props.destructive ? "danger" : "primary"}
            onPress={() => {
              props.onConfirm();
              props.onOpenChange(false);
            }}
          />
        </View>
      }
    />
  );
}

/** Invokes the OS-native alert dialog via `nsh/base` `AlertDialog.show`. */
export function showNativeAlert(options: { title: string; message?: string; confirmLabel?: string; cancelLabel?: string }) {
  return NativeAlertDialog.show({
    title: options.title,
    description: options.message,
    actions: [
      { id: "cancel", label: options.cancelLabel ?? "Cancel", role: "cancel" },
      { id: "confirm", label: options.confirmLabel ?? "OK", role: "default" },
    ],
  });
}

export interface CommandAction {
  id: string;
  label: string;
  group?: string;
  shortcut?: string;
  keywords?: string[];
  disabled?: boolean;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: readonly CommandAction[];
  /** Automatically bind Cmd/Ctrl+K globally to toggle this palette (default `true`). */
  enableGlobalShortcut?: boolean;
  placeholder?: string;
  emptyText?: string;
}

/** Keyboard-first Cmd/Ctrl+K command palette combining `Dialog` and `nsh/base` `Command`. */
export function CommandPalette(props: CommandPaletteProps) {
  if (props.enableGlobalShortcut !== false) {
    const unbind = keymap.bind({
      "mod+k": () => props.onOpenChange(!props.open),
    });
    cleanup(unbind);
  }

  const items = (): CommandItem[] =>
    props.actions.map((a) => ({
      id: a.id,
      label: a.label,
      group: a.group,
      shortcut: a.shortcut,
      keywords: a.keywords,
      disabled: a.disabled,
    }));

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange} class="w-[540px] p-0">
      <BaseCommand
        items={items()}
        placeholder={props.placeholder ?? "Type a command or search…"}
        autoFocus
        onCancel={() => props.onOpenChange(false)}
        onSelect={(e) => {
          const hit = props.actions.find((a) => a.id === e.id);
          props.onOpenChange(false);
          hit?.onSelect();
        }}
        searchBarClass="px-3 py-2 border-b border-border flex-row items-center gap-2"
        searchClass="flex-1 text-base text-foreground placeholder:text-subtle-foreground"
        listClass="max-h-[320px] p-1"
        itemClass="h-8 px-2 rounded-sm text-sm text-popover-foreground hover:bg-muted focus:bg-selected"
        groupClass="px-2 pt-2 pb-1 text-xs font-semibold text-muted-foreground"
        empty={
          <View class="py-8 items-center">
            <Text class="text-sm text-muted-foreground">{props.emptyText ?? "No matching commands."}</Text>
          </View>
        }
      />
      <View class="px-3 py-1.5 border-t border-border bg-surface flex-row items-center justify-between">
        <Text class="text-[11px] font-mono text-subtle-foreground">↑↓ Navigate · ↵ Select · Esc Close</Text>
        <Text class="text-[11px] font-mono text-subtle-foreground">⌘K</Text>
      </View>
    </Dialog>
  );
}

import { reduceMotion, signal, Text, View, type JSX } from "nsh";
import { Button as BaseButton, ResizablePanel, ResizablePanelGroup } from "nsh/base";
import { TabBar as MobileTabBar } from "nsh/mobile";
import { BrandMark, type BrandMarkProps } from "../brand-mark";
import { Icon, type KisoIconName } from "../icons";
import { isDesktopViewport, isPhoneViewport, mobileApisAvailable, safeAreaClass } from "../platform";
import type { KisoColorSchemePreference } from "../theme";
import { BackgroundCanvas, kisoAppearance, KisoPanelSurface } from "./appearance";
import { Dot, type BadgeTone } from "./badge";
import { Button, IconButton } from "./button";
import { Separator } from "./card";
import { Breadcrumb, type BreadcrumbItem } from "./navigation";
import { Drawer, Popover } from "./overlay";
import { ThemeSelector } from "./radio-group";

const NAV_BADGE_TONE: Record<BadgeTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  accent: "bg-accent-surface text-accent-ink",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  danger: "bg-danger-surface text-danger",
  info: "bg-info-surface text-info",
};

const NAV_BADGE_ON_PRIMARY: Record<BadgeTone, string> = {
  neutral: "bg-card text-foreground",
  accent: "bg-card text-foreground",
  success: "bg-card text-success",
  warning: "bg-card text-warning",
  danger: "bg-card text-danger",
  info: "bg-card text-info",
};

export interface NavItem {
  id: string;
  label: string;
  icon?: KisoIconName;
  iconElement?: JSX.Element;
  badge?: string;
  badgeTone?: BadgeTone;
  /** Optional section heading rendered above the first item of a group in the sidebar. */
  group?: string;
  /** Optional status indicator dot rendered on the trailing edge (e.g. warning restock indicator). */
  dot?: BadgeTone;
}

export interface BottomNavProps {
  items: readonly NavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Use native `UITabBar` / Material 3 `TabBar` on iOS & Android when true (default `true`). */
  nativeOnMobile?: boolean;
  class?: string;
}

/** Bottom navigation bar for phone viewports, delegating to `nsh/mobile` `TabBar` on native mobile. */
export function BottomNav(props: BottomNavProps) {
  if (props.nativeOnMobile !== false && mobileApisAvailable()) {
    const selectedIndex = () => Math.max(0, props.items.findIndex((item) => item.id === props.activeId));
    return (
      <MobileTabBar
        selectedIndex={selectedIndex()}
        items={props.items.map((item) => ({ title: item.label, badge: item.badge ?? null }))}
        onChange={(e) => {
          const item = props.items[e.index];
          if (item) props.onSelect(item.id);
        }}
        class={props.class}
      />
    );
  }

  const moreOpen = signal(false);
  const overflow = props.items.length > 5;
  const inBar = overflow ? props.items.slice(0, 4) : props.items;
  const rest = overflow ? props.items.slice(4) : [];
  const restActive = () => rest.some((i) => i.id === props.activeId);

  return (
    <>
      <View
        role="tablist"
        accessibilityLabel="Navigation"
        class={`flex-row items-stretch border-t border-border bg-surface ${safeAreaClass(["bottom"])} ${props.class ?? ""}`.trim()}
      >
        {inBar.map((item) => {
          const selected = () => props.activeId === item.id;
          return (
            <BaseButton
              role="tab"
              selected={selected()}
              accessibilityLabel={item.label}
              onPress={() => props.onSelect(item.id)}
              class={`flex-1 h-14 items-center justify-center gap-0.5 border-t-2 focus-visible:ring-2 focus-visible:ring-ring ${selected() ? "border-foreground" : "border-transparent hover:bg-muted"}`}
            >
              <View class="relative flex-row items-center justify-center">
                {item.icon ? <Icon name={item.icon} size={18} tone={selected() ? "foreground" : "muted"} /> : null}
                {item.dot ? (
                  <View class="absolute -top-0.5 -right-2">
                    <Dot tone={item.dot} size={6} />
                  </View>
                ) : null}
              </View>
              <Text class={`text-xs ${selected() ? "text-foreground font-semibold" : "text-muted-foreground"}`}>
                {item.label}
              </Text>
            </BaseButton>
          );
        })}
        {overflow ? (
          <BaseButton
            role="tab"
            selected={restActive()}
            accessibilityLabel="More"
            onPress={() => moreOpen.set(true)}
            class={`flex-1 h-14 items-center justify-center gap-0.5 border-t-2 focus-visible:ring-2 focus-visible:ring-ring ${restActive() ? "border-foreground" : "border-transparent hover:bg-muted"}`}
          >
            <Icon name="ellipsis" size={18} tone={restActive() ? "foreground" : "muted"} />
            <Text class={`text-xs ${restActive() ? "text-foreground font-semibold" : "text-muted-foreground"}`}>More</Text>
          </BaseButton>
        ) : null}
      </View>
      {overflow ? (
        <Drawer open={moreOpen()} onOpenChange={(o) => moreOpen.set(o)} side="bottom" title="More">
          <View class="gap-1">
            {rest.map((item) => {
              const active = () => props.activeId === item.id;
              return (
                <BaseButton
                  selected={active()}
                  accessibilityLabel={item.label}
                  onPress={() => {
                    props.onSelect(item.id);
                    moreOpen.set(false);
                  }}
                  class={`h-10 px-3 rounded-(--radius) flex-row items-center gap-2.5 ${active() ? "bg-selected" : "hover:bg-muted"}`}
                >
                  {item.icon ? <Icon name={item.icon} size={16} tone={active() ? "primary" : "muted"} /> : null}
                  <Text class={`text-sm flex-1 ${active() ? "text-selected-foreground font-medium" : "text-foreground"}`}>
                    {item.label}
                  </Text>
                  {item.dot ? <Dot tone={item.dot} /> : null}
                </BaseButton>
              );
            })}
          </View>
        </Drawer>
      ) : null}
    </>
  );
}

export interface AppShellProps {
  layout?: "sidebar" | "topbar";
  /** Visual framing (`"inset"` adds Kiso outer sheet frame around main pane on desktop). */
  variant?: "default" | "inset";
  /** Where the desktop sidebar collapse button lives (`"header"` matches Kiso `ConsoleShell`). */
  togglePlacement?: "header" | "sidebar";
  brand?: BrandMarkProps;
  navItems?: readonly NavItem[];
  activeNavId?: string;
  onSelectNav?: (id: string) => void;
  headerStart?: JSX.Element;
  headerEnd?: JSX.Element;
  sidebarHeader?: JSX.Element;
  sidebarFooter?: JSX.Element;
  banner?: JSX.Element;
  children?: JSX.Element;
  accessibilityLabel?: string;
  class?: string;
}

/**
 * Responsive multiplatform application shell supporting both `sidebar` and
 * `topbar` modes, `inset` framing, safe-area insets, collapsible desktop rail (`>= 1024px`)
 * with hover-to-expand mark swap, tablet drawer (`700–1023px`), and mobile bottom nav (`< 700px`).
 */
export function AppShell(props: AppShellProps) {
  const collapsed = signal(false);
  const railHovered = signal(false);
  const mobileDrawerOpen = signal(false);
  const isPhone = isPhoneViewport;
  const isDesktop = isDesktopViewport;
  const layout = () => props.layout ?? "sidebar";
  const togglePlacement = () => props.togglePlacement ?? "header";
  const isInset = () => (props.variant ?? kisoAppearance().appShell) === "inset";
  const aresta = () => kisoAppearance().visualStyle === "aresta";

  const renderNavList = (isCompact: () => boolean) => {
    const items = props.navItems ?? [];
    return (
      <View role="navigation" accessibilityLabel="Primary navigation" class="flex-1 p-2 gap-0.5">
        {items.map((item, idx) => {
          const active = () => props.activeNavId === item.id;
          const prevGroup = idx > 0 ? items[idx - 1].group : undefined;
          const isNewGroup = Boolean(item.group && item.group !== prevGroup);
          return (
            <View class="gap-0.5">
              {isNewGroup && idx > 0 ? <View class={aresta() ? "h-3" : "my-1.5 h-px bg-sidebar-border"} /> : null}
              {isNewGroup ? (
                <View class="h-6 justify-center px-[14px] overflow-hidden">
                  {() =>
                    isCompact() ? null : (
                      <Text class="text-[11px] font-semibold tracking-wider text-subtle-foreground whitespace-nowrap">
                        {item.group!.toUpperCase()}
                      </Text>
                    )
                  }
                </View>
              ) : null}
              <BaseButton
                selected={active()}
                accessibilityLabel={item.label}
                onPress={() => {
                  props.onSelectNav?.(item.id);
                  mobileDrawerOpen.set(false);
                }}
                class={`relative h-9 pl-[14px] pr-2.5 flex-row items-center gap-2.5 rounded-(--radius) focus-visible:ring-2 focus-visible:ring-ring ${
                  aresta() && active() ? "bg-primary" : "hover:bg-accent-surface-hover"
                }`}
              >
                {() =>
                  active() && !aresta() ? (
                    <View class="absolute -left-2 top-1 bottom-1 w-0.5 rounded-full bg-link" />
                  ) : null
                }
                {item.iconElement || item.icon ? (
                  <View class={`relative shrink-0 items-center justify-center ${item.iconElement ? "" : "w-4 h-4"}`.trim()}>
                    {item.iconElement ?? (
                      <Icon name={item.icon!} size={16} tone={active() ? (aresta() ? "primary-foreground" : "primary") : "muted"} />
                    )}
                    {() =>
                      isCompact() && item.dot ? (
                        <View class="absolute -top-0.5 -right-1.5">
                          <Dot tone={item.dot} size={6} />
                        </View>
                      ) : null
                    }
                  </View>
                ) : null}
                {() =>
                  isCompact() ? null : (
                    <Text class={`text-[13px] flex-1 truncate ${active() ? (aresta() ? "text-primary-foreground font-medium" : "text-selected-foreground font-medium") : "text-muted-foreground"}`}>
                      {item.label}
                    </Text>
                  )
                }
                {() => (!isCompact() && item.dot ? <Dot tone={item.dot} /> : null)}
                {() =>
                  !isCompact() && item.badge ? (
                    <Text class={`px-1 rounded-xs text-xs tabular-nums ${(aresta() && active() ? NAV_BADGE_ON_PRIMARY : NAV_BADGE_TONE)[item.badgeTone ?? "neutral"]}`}>{item.badge}</Text>
                  ) : null
                }
              </BaseButton>
            </View>
          );
        })}
      </View>
    );
  };

  if (layout() === "topbar") {
    return (
      <View
        accessibilityLabel={props.accessibilityLabel ?? "Application"}
        class={`relative flex-1 bg-background ${safeAreaClass(["top"])} ${props.class ?? ""}`.trim()}
      >
        <BackgroundCanvas />
        <View
          class={`h-14 px-4 flex-row items-center gap-3 ${
            kisoAppearance().brandBar === "full" ? "border-b-2 border-b-primary bg-accent-surface" : "border-b border-border bg-surface"
          }`}
        >
          {props.brand ? <BrandMark {...props.brand} /> : null}
          {props.headerStart}
          {() =>
            !isPhone() && props.navItems?.length ? (
              <View role="tablist" accessibilityLabel="Navigation" class="flex-row items-stretch h-full gap-1">
                {props.navItems.map((item) => {
                  const active = () => props.activeNavId === item.id;
                  return (
                    <BaseButton
                      role="tab"
                      selected={active()}
                      accessibilityLabel={item.label}
                      onPress={() => props.onSelectNav?.(item.id)}
                      class={`px-2.5 flex-row items-center gap-1.5 border-b-2 ${active() ? "border-primary" : "border-transparent hover:bg-muted"}`}
                    >
                      {item.icon ? <Icon name={item.icon} size={15} tone={active() ? "primary" : "muted"} /> : null}
                      <Text class={`text-[14px] ${active() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                        {item.label}
                      </Text>
                    </BaseButton>
                  );
                })}
              </View>
            ) : null
          }
          <View class="flex-1" />
          {props.headerEnd}
        </View>
        {props.banner}
        <View class="flex-1 min-h-0">{props.children}</View>
        {() =>
          isPhone() && props.navItems?.length ? (
            <BottomNav items={props.navItems} activeId={props.activeNavId ?? ""} onSelect={(id) => props.onSelectNav?.(id)} />
          ) : null
        }
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? "Application"}
      class={`relative flex-1 flex-row ${
        isInset() && isDesktop()
          ? kisoAppearance().background !== "solid"
            ? "bg-background"
            : "bg-sidebar"
          : "bg-background"
      } ${safeAreaClass(["top"])} ${props.class ?? ""}`.trim()}
    >
      {() =>
        isInset() && isDesktop() && kisoAppearance().brandBar === "full" ? (
          <View class="pointer-events-none absolute top-0 left-0 right-0 h-[69px] bg-accent-surface border-b-2 border-b-primary" />
        ) : null
      }
      {() =>
        isDesktop() ? (
          <View
            class={`${aresta() ? "m-2 rounded-[15px] border border-sidebar-border" : isInset() ? "" : "border-r border-sidebar-border"} ${
              isInset() && kisoAppearance().brandBar === "full" ? "bg-transparent" : "bg-sidebar"
            } ${aresta() ? "" : "h-full"} shrink-0 overflow-hidden ${
              reduceMotion() ? "" : "transition-all duration-150"
            } ${collapsed() ? "w-[60px]" : "w-[232px]"}`.trim()}
          >
            {() =>
              !props.brand && !collapsed() && togglePlacement() !== "sidebar" && (aresta() || props.sidebarHeader) ? null : (
                <View
                  class={`${
                    isInset() && kisoAppearance().brandBar === "full"
                      ? "h-[69px] pt-3 bg-transparent border-b-0"
                      : aresta()
                        ? "h-14 bg-transparent"
                        : "h-14 border-b-2 border-b-primary bg-accent-surface"
                  } pl-4 pr-3 flex-row items-center justify-between overflow-hidden`}
                >
                  {() =>
                    collapsed() ? (
                      props.brand ? (
                        <BaseButton
                          accessibilityLabel="Expand sidebar"
                          onMouseEnter={() => railHovered.set(true)}
                          onMouseLeave={() => railHovered.set(false)}
                          onPress={() => {
                            railHovered.set(false);
                            collapsed.set(false);
                          }}
                          class="w-7 h-7 rounded-(--radius) items-center justify-center focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {() =>
                            railHovered() ? (
                              <Icon name="panel-left-open" size={18} tone="primary" />
                            ) : (
                              <BrandMark {...props.brand!} name={undefined} subtitle={undefined} size={props.brand!.size ?? 28} />
                            )
                          }
                        </BaseButton>
                      ) : (
                        <IconButton
                          accessibilityLabel="Expand sidebar"
                          icon="panel-left-open"
                          size="sm"
                          variant="ghost"
                          onPress={() => collapsed.set(false)}
                        />
                      )
                    ) : (
                      <>
                        {props.brand ? <BrandMark {...props.brand} size={props.brand.size ?? 28} /> : <View />}
                        {togglePlacement() === "sidebar" ? (
                          <IconButton
                            accessibilityLabel="Collapse sidebar"
                            icon="panel-left-close"
                            size="xs"
                            variant="ghost"
                            onPress={() => collapsed.set(true)}
                          />
                        ) : null}
                      </>
                    )
                  }
                </View>
              )
            }
            {() => (!collapsed() && props.sidebarHeader ? <View class="px-2 pt-2">{props.sidebarHeader}</View> : null)}
            {renderNavList(() => collapsed())}
            {() =>
              !collapsed() && props.sidebarFooter ? (
                <View class="p-2 border-t border-sidebar-border">{props.sidebarFooter}</View>
              ) : null
            }
          </View>
        ) : null
      }

      <View class="relative flex-1 min-w-0 min-h-0">
        {() => (isInset() && isDesktop() && kisoAppearance().brandBar === "full" ? null : <BackgroundCanvas />)}
        <View
          class={`relative flex-1 min-w-0 min-h-0 ${isInset() && isDesktop() ? "m-3" : ""}`.trim()}
        >
          {() =>
            isInset() && isDesktop() ? (
              <KisoPanelSurface
                scope="outer"
                surfaceToken={
                  kisoAppearance().outerBorders === "none"
                    ? "transparent"
                    : kisoAppearance().brandBar === "full" || kisoAppearance().background === "solid"
                      ? "background"
                      : "transparent"
                }
                class="pointer-events-none absolute inset-0"
              />
            ) : null
          }
          {() =>
            isInset() && isDesktop() && kisoAppearance().brandBar === "full" ? (
              <BackgroundCanvas />
            ) : null
          }
          <View
            class={`relative h-14 px-4 flex-row items-center gap-2.5 ${
              aresta()
                ? "bg-background"
                : isInset() && isDesktop()
                ? kisoAppearance().brandBar === "full"
                  ? "border-b border-border bg-card/80"
                  : "border-b border-border bg-transparent"
                : kisoAppearance().brandBar === "full"
                  ? "border-b-2 border-b-primary bg-accent-surface"
                  : "border-b border-border bg-surface"
            }`}
          >
            {() => {
              if (isDesktop()) {
                if (togglePlacement() !== "header") return null;
                return (
                  <IconButton
                    accessibilityLabel={collapsed() ? "Expand sidebar" : "Collapse sidebar"}
                    icon={collapsed() ? "panel-left-open" : "panel-left-close"}
                    size="sm"
                    variant="ghost"
                    onPress={() => collapsed.set(!collapsed())}
                  />
                );
              }
              if (!isPhone()) {
                return (
                  <IconButton
                    accessibilityLabel="Open menu"
                    icon="menu"
                    size="sm"
                    variant="ghost"
                    onPress={() => mobileDrawerOpen.set(true)}
                  />
                );
              }
              const manyNav = (props.navItems?.length ?? 0) > 5;
              return (
                <View class="flex-row items-center gap-2.5 shrink-0">
                  {manyNav ? (
                    <IconButton
                      accessibilityLabel="Open menu"
                      icon="menu"
                      size="sm"
                      variant="ghost"
                      onPress={() => mobileDrawerOpen.set(true)}
                    />
                  ) : props.brand ? (
                    <BrandMark {...props.brand} name={undefined} subtitle={undefined} size={24} />
                  ) : null}
                </View>
              );
            }}
            <View class="flex-1 min-w-0 flex-row items-center">{props.headerStart}</View>
            <View class="flex-row items-center gap-2 shrink-0">{props.headerEnd}</View>
          </View>
          {props.banner}
          <View class="relative flex-1 min-h-0">{props.children}</View>
          {() =>
            isPhone() && props.navItems?.length ? (
              <BottomNav items={props.navItems} activeId={props.activeNavId ?? ""} onSelect={(id) => props.onSelectNav?.(id)} />
            ) : null
          }
        </View>
      </View>

      <Drawer
        open={mobileDrawerOpen()}
        onOpenChange={(open) => mobileDrawerOpen.set(open)}
        side="left"
        title={props.brand?.name ?? "Navigation"}
      >
        {renderNavList(() => false)}
      </Drawer>
    </View>
  );
}

export interface ConsoleShellProps extends Omit<AppShellProps, "headerStart" | "headerEnd"> {
  breadcrumbs?: readonly BreadcrumbItem[];
  user?: { name: string; email?: string };
  themePreference?: KisoColorSchemePreference;
  onThemePreferenceChange?: (next: KisoColorSchemePreference) => void;
  onSignOut?: () => void;
  headerActions?: JSX.Element;
  accountMenuExtra?: JSX.Element;
}

/** Standard Kiso console shell composing `AppShell`, responsive `Breadcrumb`, and an account/theme `Popover`. */
export function ConsoleShell(props: ConsoleShellProps) {
  const menuOpen = signal(false);
  const isPhone = isPhoneViewport;
  const currentCrumb = () => {
    const list = props.breadcrumbs ?? [];
    return list.length > 0 ? list[list.length - 1].label : (props.brand?.name ?? "");
  };
  return (
    <AppShell
      layout={props.layout}
      variant={props.variant}
      togglePlacement={props.togglePlacement ?? "header"}
      brand={props.brand}
      navItems={props.navItems}
      activeNavId={props.activeNavId}
      onSelectNav={props.onSelectNav}
      sidebarHeader={props.sidebarHeader}
      sidebarFooter={props.sidebarFooter}
      banner={props.banner}
      accessibilityLabel={props.accessibilityLabel}
      class={props.class}
      headerStart={
        props.breadcrumbs?.length ? (
          <>
            {() =>
              isPhone() ? (
                <Text class="text-sm font-medium text-foreground truncate">
                  {currentCrumb()}
                </Text>
              ) : (
                <Breadcrumb items={props.breadcrumbs!} />
              )
            }
          </>
        ) : undefined
      }
      headerEnd={
        <View class="flex-row items-center gap-2">
          {props.headerActions}
          {props.user || props.onThemePreferenceChange ? (
            <Popover
              open={menuOpen()}
              onOpenChange={(open) => menuOpen.set(open)}
              placement="bottom"
              align="end"
              popupClass="w-[236px] p-2.5"
              trigger={
                <IconButton
                  accessibilityLabel="Account"
                  icon="circle-user"
                  variant="ghost"
                  size="sm"
                />
              }
            >
              <View class="gap-2">
                {props.user ? (
                  <View class="px-1 gap-0.5">
                    <Text class="text-[13px] font-medium text-popover-foreground">{props.user.name}</Text>
                    {props.user.email ? <Text class="text-xs text-muted-foreground">{props.user.email}</Text> : null}
                  </View>
                ) : null}
                {props.user && props.onThemePreferenceChange ? <Separator /> : null}
                {props.onThemePreferenceChange ? (
                  <ThemeSelector
                    variant="compact"
                    value={props.themePreference ?? "system"}
                    onChange={props.onThemePreferenceChange}
                    class="px-1"
                  />
                ) : null}
                {props.accountMenuExtra}
                {props.onSignOut ? (
                  <View class="gap-2">
                    <Separator />
                    <Button
                      label="Sign out"
                      icon="log-out"
                      variant="ghost"
                      size="sm"
                      class="w-full justify-start"
                      onPress={() => {
                        menuOpen.set(false);
                        props.onSignOut?.();
                      }}
                    />
                  </View>
                ) : null}
              </View>
            </Popover>
          ) : null}
        </View>
      }
    >
      {props.children}
    </AppShell>
  );
}

export interface SplitProps {
  direction?: "horizontal" | "vertical";
  first: JSX.Element;
  second: JSX.Element;
  defaultRatio?: number;
  minFirst?: number;
  minSecond?: number;
  class?: string;
}

/** Resizable two-pane split built on `nsh/base` `ResizablePanelGroup`. */
export function Split(props: SplitProps) {
  const firstSize = Math.round((props.defaultRatio ?? 0.5) * 100);
  const secondSize = 100 - firstSize;
  const horizontal = (props.direction ?? "horizontal") === "horizontal";

  return (
    <ResizablePanelGroup
      axis={horizontal ? "horizontal" : "vertical"}
      handleClass={`${horizontal ? "w-px" : "h-px"} bg-border hover:bg-ring focus-visible:bg-ring`}
      class={`flex-1 min-h-0 min-w-0 ${props.class ?? ""}`.trim()}
    >
      <ResizablePanel size={firstSize} minSize={props.minFirst ?? 15} class="min-w-0 min-h-0">
        {props.first}
      </ResizablePanel>
      <ResizablePanel size={secondSize} minSize={props.minSecond ?? 15} class="min-w-0 min-h-0">
        {props.second}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

import { memo, type ComponentType } from "react";
import type { CatalogId } from "../catalog";
import { AccentSelectorDemo } from "./accent-selector-demo";
import { AlertDemo } from "./alert-demo";
import { AppShellDemo } from "./app-shell-demo";
import { BadgeDemo } from "./badge-demo";
import { BottomNavDemo } from "./bottom-nav-demo";
import { BrandMarkDemo } from "./brand-mark-demo";
import { BreadcrumbDemo } from "./breadcrumb-demo";
import { ButtonDemo } from "./button-demo";
import { CardDemo } from "./card-demo";
import { CheckboxDemo } from "./checkbox-demo";
import { ChipInputDemo } from "./chip-input-demo";
import { CodeBlockDemo } from "./code-block-demo";
import { CodeEditorDemo } from "./code-editor-demo";
import { OutputPanelDemo, TestRunnerDemo } from "./code-output-demo";
import { ComboboxDemo } from "./combobox-demo";
import { CommandPaletteDemo } from "./command-palette-demo";
import { DetailSelectDemo } from "./detail-select-demo";
import { DiagramDemo } from "./diagram-demo";
import { DotDemo } from "./dot-demo";
import { DrawerDemo } from "./drawer-demo";
import { DropdownMenuDemo } from "./dropdown-menu-demo";
import { EmptyStateDemo } from "./empty-state-demo";
import { FilterInputDemo } from "./filter-input-demo";
import { FormFieldDemo } from "./form-field-demo";
import { FormActionsDemo, FormDemo } from "./forms-demo";
import { FileDropzoneDemo, RadioGroupDemo, StepsDemo } from "./guided-input-demo";
import { HeaderDemo } from "./header-demo";
import { HelperTextDemo } from "./helper-text-demo";
import { IconButtonDemo } from "./icon-button-demo";
import { InputDemo } from "./input-demo";
import { KvDemo } from "./kv-demo";
import { LabelDemo } from "./label-demo";
import { LinkDemo } from "./link-demo";
import { LogViewDemo } from "./log-view-demo";
import { MarkdownEditorDemo } from "./markdown-editor-demo";
import { MediaPreviewDemo } from "./media-preview-demo";
import { MetricsDemo } from "./metrics-demo";
import { ModalDialogDemo } from "./modal-dialog-demo";
import { NavigationDemo } from "./navigation-demo";
import { PageHeaderDemo } from "./page-header-demo";
import { PaginationDemo } from "./pagination-demo";
import { PaneGridDemo } from "./pane-grid-demo";
import { PasswordInputDemo } from "./password-input-demo";
import { PopoverDemo } from "./popover-demo";
import { ScopeSwitcherDemo } from "./scope-switcher-demo";
import { ConsoleShellDemo, DetailPageDemo, FormPageDemo, LifecycleDemo, ListPageDemo, StatusBadgeDemo } from "./screens-demo";
import { SearchDemo } from "./search-demo";
import { SelectDemo } from "./select-demo";
import { SeparatorDemo } from "./separator-demo";
import { SettingsDemo } from "./settings-demo";
import { SidebarDemo } from "./sidebar-demo";
import { FeatureGridDemo, FeatureListDemo, PerspectiveStackDemo, SiteFooterDemo, SiteHeaderDemo, SiteHeadingDemo, SiteSectionDemo, WindowFrameDemo } from "./site-demo";
import { SkeletonDemo } from "./skeleton-demo";
import { PresenterViewDemo, SlideDemo } from "./slide-demo";
import { SparklineDemo } from "./sparkline-demo";
import { SpinnerDemo } from "./spinner-demo";
import { SplitDemo } from "./split-demo";
import { StatDemo } from "./stat-demo";
import { StepBarDemo, StepListDemo } from "./steps-demo";
import { SwitchDemo } from "./switch-demo";
import { TableDemo } from "./table-demo";
import { TabsDemo } from "./tabs-demo";
import { TextareaDemo } from "./textarea-demo";
import { ThemeSelectorDemo } from "./theme-selector-demo";
import { ToastDemo } from "./toast-demo";
import { TooltipDemo } from "./tooltip-demo";
import { ValidationMessageDemo } from "./validation-message-demo";
import type { GalleryLook } from "./demo-props";

// Catalogue previews. Every entry renders the published component, so the
// gallery cannot drift from what @momoi-labs/kiso-react ships.
const demos: Record<CatalogId, ComponentType<GalleryLook>> = {
  steps: StepsDemo,
  "radio-group": RadioGroupDemo,
  "file-dropzone": FileDropzoneDemo,
  button: ButtonDemo,
  "icon-button": IconButtonDemo,
  input: InputDemo,
  "password-input": PasswordInputDemo,
  textarea: TextareaDemo,
  "code-editor": CodeEditorDemo,
  "markdown-editor": MarkdownEditorDemo,
  settings: SettingsDemo,
  select: SelectDemo,
  combobox: ComboboxDemo,
  "detail-select": DetailSelectDemo,
  "media-preview": MediaPreviewDemo,
  checkbox: CheckboxDemo,
  switch: SwitchDemo,
  "chip-input": ChipInputDemo,
  "filter-input": FilterInputDemo,
  form: FormDemo,
  "form-actions": FormActionsDemo,
  label: LabelDemo,
  "form-field": FormFieldDemo,
  "helper-text": HelperTextDemo,
  "validation-message": ValidationMessageDemo,
  search: SearchDemo,
  badge: BadgeDemo,
  table: TableDemo,
  "empty-state": EmptyStateDemo,
  stat: StatDemo,
  sparkline: SparklineDemo,
  chart: () => <MetricsDemo component="chart" />,
  "chart-legend": () => <MetricsDemo component="chart-legend" />,
  meter: () => <MetricsDemo component="meter" />,
  "bar-gauge": () => <MetricsDemo component="bar-gauge" />,
  disclosure: () => <MetricsDemo component="disclosure" />,
  "time-range-control": () => <MetricsDemo component="time-range-control" />,
  "dashboard-grid": () => <MetricsDemo component="dashboard-grid" />,
  "pane-grid": PaneGridDemo,
  kv: KvDemo,
  diagram: DiagramDemo,
  dot: DotDemo,
  "status-badge": StatusBadgeDemo,
  "code-block": CodeBlockDemo,
  "log-view": LogViewDemo,
  "output-panel": OutputPanelDemo,
  "test-runner": TestRunnerDemo,
  "step-list": StepListDemo,
  "step-bar": StepBarDemo,
  card: CardDemo,
  "page-header": PageHeaderDemo,
  lifecycle: LifecycleDemo,
  "list-page": ListPageDemo,
  "form-page": FormPageDemo,
  "detail-page": DetailPageDemo,
  header: HeaderDemo,
  "brand-mark": BrandMarkDemo,
  sidebar: SidebarDemo,
  "app-shell": AppShellDemo,
  "console-shell": ConsoleShellDemo,
  split: SplitDemo,
  separator: SeparatorDemo,
  navigation: NavigationDemo,
  "bottom-nav": BottomNavDemo,
  breadcrumb: BreadcrumbDemo,
  "scope-switcher": ScopeSwitcherDemo,
  link: LinkDemo,
  tabs: TabsDemo,
  pagination: PaginationDemo,
  "theme-selector": ThemeSelectorDemo,
  "accent-selector": AccentSelectorDemo,
  "site-section": SiteSectionDemo,
  "site-header": SiteHeaderDemo,
  "site-heading": SiteHeadingDemo,
  "site-footer": SiteFooterDemo,
  "feature-grid": FeatureGridDemo,
  "feature-list": FeatureListDemo,
  "window-frame": WindowFrameDemo,
  "perspective-stack": PerspectiveStackDemo,
  slide: SlideDemo,
  "presenter-view": PresenterViewDemo,
  alert: AlertDemo,
  spinner: SpinnerDemo,
  skeleton: SkeletonDemo,
  toast: ToastDemo,
  "modal-dialog": ModalDialogDemo,
  drawer: DrawerDemo,
  popover: PopoverDemo,
  "dropdown-menu": DropdownMenuDemo,
  tooltip: TooltipDemo,
  "command-palette": CommandPaletteDemo,
};

export const Demo = memo(function Demo({ id, ...props }: GalleryLook & { id: CatalogId }) {
  const Component = demos[id];
  return <Component {...props} />;
});

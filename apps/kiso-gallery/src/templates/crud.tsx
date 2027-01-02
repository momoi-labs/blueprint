import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AlertCircle, Pencil, Plus } from "lucide-react";
import {
  Alert,
  Button,
  DetailPage,
  FormField,
  FormPage,
  Input,
  KV,
  KVKey,
  KVValue,
  Kbd,
  Label,
  Link,
  ListPage,
  Search,
  Separator,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
  ValidationMessage,
  type PageWidth,
} from "@momoi-labs/kiso-react";
import { StockBadge, categories, modified, money, shopHref, stockState, type Product } from "./shop-data";

export const consoleScreens = [
  ["list", "List"],
  ["empty", "Empty list"],
  ["edit", "Edit"],
  ["edit-dirty", "Edit with changes"],
  ["create", "Create"],
  ["detail", "Detail"],
] as const;
export type ConsoleScreen = (typeof consoleScreens)[number][0];
export const consoleLayouts: readonly PageWidth[] = ["left", "center", "right", "full"];
export const detailTabs = ["overview", "stock", "orders"] as const;
export type DetailTab = (typeof detailTabs)[number];
const formerTabs: Record<string, DetailTab> = { nodes: "stock", events: "orders" };
export const readTab = (value = ""): DetailTab => detailTabs.find(tab => tab === value) ?? formerTabs[value] ?? "overview";
export const defaultLayout = (screen: ConsoleScreen): PageWidth =>
  screen === "list" || screen === "empty" || screen === "detail" ? "full" : "left";
export const crudPath = (screen: ConsoleScreen, layout?: string, tab?: DetailTab, sku?: string) =>
  ["crud", screen, ...(layout || tab ? [layout ?? defaultLayout(screen)] : []), ...(tab ? [tab] : [])].join("/")
  + (sku && (screen === "detail" || screen === "edit" || screen === "edit-dirty") ? `?sku=${encodeURIComponent(sku)}` : "");

type Go = (screen: ConsoleScreen, tab?: DetailTab) => void;

function ProductsScreen({ products, width, go, open }: { products: Product[]; width: PageWidth; go: Go; open: (sku: string) => void }) {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const needle = query.trim().toLowerCase();
  const rows = products.filter(product => `${product.name} ${product.sku}`.toLowerCase().includes(needle));
  const clear = () => {
    setQuery("");
    document.getElementById(searchId)?.focus();
  };
  return <ListPage
    width={width}
    title="Products"
    action={{ label: "Create product", icon: <Plus className="icon" aria-hidden="true" />, onClick: () => go("create") }}
    state={products.length === 0 ? "empty" : "ready"}
    empty={{ title: "No products yet", text: "A product appears here once you create one." }}
    filters={<search className="list-filters">
      <Search id={searchId} aria-label="Search products" placeholder="Search by name or SKU" value={query} onChange={event => setQuery(event.target.value)} />
      {query && <Button variant="ghost" onClick={clear}>Clear search</Button>}
    </search>}
    count={`${rows.length} of ${products.length} products`}
  >
    <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="cell-secondary">SKU</TableHead><TableHead className="num cell-secondary">Price</TableHead><TableHead className="num">Stock</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
    <TableBody>
      {rows.map(product => <TableRow key={product.sku}>
        <TableCell>
          <Link href={`${shopHref(crudPath("detail"))}?sku=${product.sku}`} onClick={event => { if (modified(event)) return; event.preventDefault(); open(product.sku); }}>{product.name}</Link>
        </TableCell>
        <TableCell className="mono cell-secondary">{product.sku}</TableCell>
        <TableCell className="num cell-secondary">{money(product.price)}</TableCell>
        <TableCell className="num">{product.stock}</TableCell>
        <TableCell><StockBadge product={product} /></TableCell>
      </TableRow>)}
      {rows.length === 0 && <TableRow><TableCell colSpan={5} className="muted">No product matches this search.</TableCell></TableRow>}
    </TableBody>
  </ListPage>;
}

type Draft = { name: string; sku: string; category: string; price: string; stock: string };
type DraftErrors = Partial<Record<keyof Draft, string>>;
const draftOf = (product: Product): Draft =>
  ({ name: product.name, sku: product.sku, category: product.category, price: product.price.toFixed(2), stock: String(product.stock) });
const same = (first: Draft, second: Draft) => (Object.keys(first) as (keyof Draft)[]).every(key => first[key] === second[key]);

function check(draft: Draft, taken: string[]) {
  const errors: DraftErrors = {};
  if (!draft.name.trim()) errors.name = "Enter a product name.";
  if (!/^[A-Z]{3}-\d{4}$/.test(draft.sku.trim())) errors.sku = "Use three letters, a dash and four digits, like SHU-0406.";
  else if (taken.includes(draft.sku.trim())) errors.sku = "Another product uses this SKU.";
  if (!/^\d+(\.\d{1,2})?$/.test(draft.price.trim())) errors.price = "Enter a price like 24.00.";
  if (!/^\d+$/.test(draft.stock.trim())) errors.stock = "Enter a whole number, 0 or more.";
  return errors;
}

const flagged = (message?: string) => message && <><AlertCircle className="icon icon-sm" aria-hidden="true" />{message}</>;

function useProductForm(start: Draft, taken: string[]) {
  const id = useId();
  const [draft, setDraft] = useState(start);
  const [errors, setErrors] = useState<DraftErrors>({});
  const update = (key: keyof Draft, value: string) => {
    setDraft(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
  };
  const field = (key: keyof Draft) => ({
    id: `${id}-${key}`,
    name: key,
    value: draft[key],
    error: flagged(errors[key]),
    onChange: (event: { target: { value: string } }) => update(key, event.target.value),
  });
  const validate = () => {
    const next = check(draft, taken);
    setErrors(next);
    const first = (Object.keys(draft) as (keyof Draft)[]).find(key => next[key]);
    if (first) document.getElementById(`${id}-${first}`)?.focus();
    return !first;
  };
  const count = Object.values(errors).filter(Boolean).length;
  return { id, draft, errors, update, field, validate, count, failed: count > 0, reset: (value: Draft) => { setDraft(value); setErrors({}); } };
}

type ProductForm = ReturnType<typeof useProductForm>;

function submitShortcut(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
  event.preventDefault();
  event.currentTarget.closest("form")?.requestSubmit();
}

function StockField({ form, hint }: { form: ProductForm; hint: ReactNode }) {
  const id = `${form.id}-stock`;
  const value = Number(form.draft.stock);
  const valid = /^\d+$/.test(form.draft.stock.trim());
  const step = (change: number) => form.update("stock", String(Math.max(0, (valid ? value : 0) + change)));
  const error = form.errors.stock;
  return <div className="field" data-layout="stacked">
    <Label htmlFor={id}>Stock</Label>
    <div className="field-control stock-control">
      <Input id={id} name="stock" className="mono" value={form.draft.stock} required inputMode="numeric" autoComplete="off"
        aria-invalid={error ? true : undefined} aria-describedby={[`${id}-help`, error && `${id}-error`].filter(Boolean).join(" ")}
        onChange={event => form.update("stock", event.target.value)} />
      <span className="stock-stepper">
        <button type="button" aria-label="Decrease stock" disabled={valid && value <= 0} onClick={() => step(-1)}>−</button>
        <button type="button" aria-label="Increase stock" onClick={() => step(1)}>+</button>
      </span>
    </div>
    <small className="field-hint stock-hint" id={`${id}-help`}>{hint}</small>
    {error && <ValidationMessage id={`${id}-error`}>{flagged(error)}</ValidationMessage>}
  </div>;
}

function ProductFields({ form, lede, summary, readOnlySku, stockHint }: { form: ProductForm; lede: string; summary: string; readOnlySku: boolean; stockHint: ReactNode }) {
  return <div className="product-form" onKeyDown={submitShortcut}>
    <p className="muted product-form-lede">{lede}</p>
    {form.failed && <Alert variant="error"><AlertCircle className="icon icon-sm" aria-hidden="true" />{form.count === 1 ? "1 field needs" : `${form.count} fields need`} attention before you can {summary}.</Alert>}
    <fieldset className="product-form-section">
      <legend>Product identity</legend>
      <FormField label="Name" required placeholder="e.g. Split-Toe Tabi Boots" autoComplete="off" {...form.field("name")} />
      <div className="product-form-pair">
        {readOnlySku
          ? <FormField label="SKU" readOnly className="mono" autoComplete="off" {...form.field("sku")} />
          : <FormField label="SKU" required className="mono" placeholder="SHU-0407" autoComplete="off" autoCapitalize="characters" spellCheck={false} {...form.field("sku")} />}
        <FormField label="Category" {...form.field("category")}>
          <select className="select" id={`${form.id}-category`} name="category" value={form.draft.category} onChange={event => form.update("category", event.target.value)}>
            {[...new Set([...categories, form.draft.category])].map(category => <option key={category}>{category}</option>)}
          </select>
        </FormField>
      </div>
    </fieldset>
    <Separator />
    <fieldset className="product-form-section">
      <legend>Pricing &amp; inventory</legend>
      <div className="product-form-pair">
        <FormField label="Price (USD)" required leading="$" suffix="USD" className="mono" placeholder="24.00" inputMode="decimal" autoComplete="off" {...form.field("price")} />
        <StockField form={form} hint={stockHint} />
      </div>
    </fieldset>
  </div>;
}

const kbdHint = (action: string) => <span className="kbd-hint">Press <Kbd>⌘↵</Kbd> to {action}</span>;

const productOf = (draft: Draft, base: Pick<Product, "reorder" | "sold" | "note">): Product => ({
  ...base,
  name: draft.name.trim(),
  sku: draft.sku.trim(),
  category: draft.category.trim() || "Tools",
  price: Number(draft.price),
  stock: Number(draft.stock),
});

function EditScreen({ product, dirtyStart, width, onSave }: { product: Product; dirtyStart: boolean; width: PageWidth; onSave: (sku: string, next: Product) => void }) {
  const [saved, setSaved] = useState(() => draftOf(product));
  const [justSaved, setJustSaved] = useState(false);
  const form = useProductForm(dirtyStart ? { ...saved, stock: String(product.stock + product.reorder) } : saved, []);
  const dirty = !same(form.draft, saved);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!dirty || !form.validate()) return;
    const next = productOf(form.draft, product);
    setSaved(draftOf(next));
    form.reset(draftOf(next));
    setJustSaved(true);
    onSave(product.sku, next);
  };
  const live = /^\d+$/.test(form.draft.stock.trim()) ? stockState({ ...product, stock: Number(form.draft.stock) }) : undefined;
  return <FormPage
    width={width}
    title={`Edit ${saved.name}`}
    mode="edit"
    submitLabel="Save"
    onSubmit={submit}
    onDiscard={() => form.reset(saved)}
    dirty={dirty}
    failed={form.failed}
    noValidate
    message={form.failed ? "Fix the marked fields, then save." : dirty ? <><strong>Unsaved changes.</strong> {kbdHint("save")}</> : justSaved ? "Saved." : undefined}
  >
    <ProductFields form={form} lede={`SKU ${saved.sku} · Reorders at ${product.reorder} units.`} summary="save changes" readOnlySku
      stockHint={<><span>Reorders at {product.reorder} units</span>{live && <span className="stock-live" data-state={live}>{live}</span>}</>} />
  </FormPage>;
}

function CreateScreen({ width, taken, reorder, go, onCreate }: { width: PageWidth; taken: string[]; reorder: number; go: Go; onCreate: (product: Product) => void }) {
  const form = useProductForm({ name: "", sku: "", category: "Tools", price: "", stock: "0" }, taken);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (form.validate()) onCreate(productOf(form.draft, { reorder, sold: 0, note: "New in the catalog." }));
  };
  return <FormPage
    width={width}
    title="New product"
    mode="create"
    submitLabel="Create product"
    onSubmit={submit}
    onCancel={() => go("list")}
    failed={form.failed}
    noValidate
    message={form.failed ? "Fix the marked fields, then create the product." : kbdHint("create")}
  >
    <ProductFields form={form} lede="Add an item to the catalog. All fields are required." summary="create this product" readOnlySku={false}
      stockHint="Opening count in units (0 or more)." />
  </FormPage>;
}

const customers = ["Rin Quietstep", "Taro Nightwalk", "Mika Rooftop"];
const ordersOf = (product: Product) => product.sold === 0 ? [] : customers.map((customer, index) => ({
  id: `#${4828 - index * 13 - (product.sku.charCodeAt(0) + product.sku.charCodeAt(1)) % 9}`,
  date: ["Sep 26", "Sep 22", "Sep 19"][index],
  customer,
  quantity: [2, 1, 3][index],
  state: index === 2 ? "Returned" : "Shipped",
}));
const movementsOf = (product: Product) => product.sold === 0
  ? [{ date: "Today", reason: "Opening stock", change: product.stock, after: product.stock }]
  : [
    { date: "Sep 26", reason: `Order ${ordersOf(product)[0].id}`, change: -2, after: product.stock },
    { date: "Sep 19", reason: "Stock count", change: -1, after: product.stock + 2 },
    { date: "Sep 02", reason: "Delivery from the supplier", change: product.reorder, after: product.stock + 3 },
  ];

function DetailScreen({ product, width, tab, go }: { product: Product; width: PageWidth; tab: DetailTab; go: Go }) {
  const orders = ordersOf(product);
  return <DetailPage
    width={width}
    title={product.name}
    action={{ label: "Edit product", icon: <Pencil className="icon" aria-hidden="true" />, onClick: () => go("edit") }}
    value={tab}
    onValueChange={next => go("detail", next as DetailTab)}
    tabs={[
      {
        value: "overview",
        label: "Overview",
        content: <KV>
          <KVKey>Status</KVKey><KVValue><StockBadge product={product} /></KVValue>
          <KVKey>In stock</KVKey><KVValue>{product.stock} units · reorder at {product.reorder}</KVValue>
          <KVKey>SKU</KVKey><KVValue className="mono">{product.sku}</KVValue>
          <KVKey>Category</KVKey><KVValue>{product.category}</KVValue>
          <KVKey>Price</KVKey><KVValue className="mono">{money(product.price)}</KVValue>
          <KVKey>Sold this month</KVKey><KVValue>{product.sold} units</KVValue>
          <KVKey>Catalog note</KVKey><KVValue>{product.note}</KVValue>
        </KV>,
      },
      {
        value: "stock",
        label: "Stock",
        content: <TableFrame frame="none">
          <Table aria-label={`Stock changes of ${product.name}`}>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Reason</TableHead><TableHead className="num">Change</TableHead><TableHead className="num">In stock</TableHead></TableRow></TableHeader>
            <TableBody>
              {movementsOf(product).map(row => <TableRow key={row.date}>
                <TableCell>{row.date}</TableCell>
                <TableCell>{row.reason}</TableCell>
                <TableCell className="num">{row.change > 0 ? `+${row.change}` : row.change}</TableCell>
                <TableCell className="num">{row.after}</TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </TableFrame>,
      },
      orders.length === 0
        ? { value: "orders", label: "Orders", empty: { title: "No orders yet", text: "Orders appear here when a customer buys this product." } }
        : {
          value: "orders",
          label: "Orders",
          content: <TableFrame frame="none">
            <Table aria-label={`Orders with ${product.name}`}>
              <TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead className="num">Units</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {orders.map(order => <TableRow key={order.id}>
                  <TableCell className="mono">{order.id}</TableCell>
                  <TableCell>{order.date}</TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell className="num">{order.quantity}</TableCell>
                  <TableCell><StatusBadge tone={order.state === "Shipped" ? "success" : "neutral"}>{order.state}</StatusBadge></TableCell>
                </TableRow>)}
              </TableBody>
            </Table>
          </TableFrame>,
        },
    ]}
  />;
}

export function ProductScreens({ screen, layout, tab, products, product, reorder, go, open, onCreate, onSave }: {
  screen: ConsoleScreen;
  layout: PageWidth;
  tab: DetailTab;
  products: Product[];
  product: Product;
  reorder: number;
  go: Go;
  open: (sku: string) => void;
  onCreate: (product: Product) => void;
  onSave: (sku: string, next: Product) => void;
}) {
  return screen === "list" || screen === "empty"
    ? <ProductsScreen key={screen} products={screen === "empty" ? [] : products} width={layout} go={go} open={open} />
    : screen === "edit" || screen === "edit-dirty"
      ? <EditScreen key={`${screen}-${product.sku}`} product={product} dirtyStart={screen === "edit-dirty"} width={layout} onSave={onSave} />
      : screen === "create"
        ? <CreateScreen width={layout} taken={products.map(item => item.sku)} reorder={reorder} go={go} onCreate={onCreate} />
        : <DetailScreen product={product} width={layout} tab={tab} go={go} />;
}

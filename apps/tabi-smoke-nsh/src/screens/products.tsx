import { signal, Text } from "nsh";
import {
  Button,
  DetailPage,
  EmptyState,
  FormField,
  FormPage,
  Input,
  KV,
  Link,
  ListPage,
  PageAction,
  Search,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-nsh";
import {
  money,
  movementsOf,
  ordersOf,
  productTone,
  stockState,
  type Product,
} from "../shop-data";

export type ProductView = "list" | "detail" | "create" | "edit";
export type DetailTab = "overview" | "stock" | "orders";

interface Draft {
  name: string;
  sku: string;
  category: string;
  price: string;
  stock: string;
}

type DraftErrors = Partial<Record<keyof Draft, string>>;

function draftOf(product: Product): Draft {
  return {
    name: product.name,
    sku: product.sku,
    category: product.category,
    price: product.price.toFixed(2),
    stock: String(product.stock),
  };
}

function sameDraft(a: Draft, b: Draft): boolean {
  return (
    a.name === b.name &&
    a.sku === b.sku &&
    a.category === b.category &&
    a.price === b.price &&
    a.stock === b.stock
  );
}

function validateDraft(draft: Draft, takenSkus: readonly string[]): DraftErrors {
  const errors: DraftErrors = {};
  if (!draft.name.trim()) errors.name = "Enter a product name.";
  if (!/^[A-Z]{3}-\d{4}$/.test(draft.sku.trim())) {
    errors.sku = "Use three letters, a dash and four digits, like SHU-0406.";
  } else if (takenSkus.includes(draft.sku.trim())) {
    errors.sku = "Another product uses this SKU.";
  }
  if (!/^\d+(\.\d{1,2})?$/.test(draft.price.trim())) errors.price = "Enter a price like 24.00.";
  if (!/^\d+$/.test(draft.stock.trim())) errors.stock = "Enter a whole number, 0 or more.";
  return errors;
}

export function ProductsListScreen(props: {
  products: readonly Product[];
  onCreate: () => void;
  onOpen: (sku: string) => void;
}) {
  const query = signal("");
  const sortField = signal<"name" | "price" | "stock" | null>(null);
  const sortDir = signal<"asc" | "desc">("asc");

  const toggleSort = (field: "name" | "price" | "stock") => {
    if (sortField() === field) {
      sortDir.set(sortDir() === "asc" ? "desc" : "asc");
    } else {
      sortField.set(field);
      sortDir.set("asc");
    }
  };

  const rows = () => {
    const needle = query().trim().toLowerCase();
    const filtered = props.products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(needle));
    const field = sortField();
    if (!field) return filtered;
    const dir = sortDir() === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (field === "price") return (a.price - b.price) * dir;
      if (field === "stock") return (a.stock - b.stock) * dir;
      return a.name.localeCompare(b.name) * dir;
    });
  };

  return (
    <ListPage
      title="Products"
      action={<PageAction label="Create product" icon="plus" onPress={props.onCreate} />}
      empty={props.products.length === 0}
      emptyTitle="No products yet"
      emptyDescription="A product appears here once you create one."
      filters={
        <Search
          accessibilityLabel="Search products"
          placeholder="Search by name or SKU"
          value={query()}
          onChange={(v) => query.set(v)}
          class="w-full"
        />
      }
    >
      <Table
        accessibilityLabel="Products"
        footer={`${rows().length} of ${props.products.length} products`}
      >
        <TableHeader>
          <TableRow>
            <TableHead weight={2.2} sortDirection={sortField() === "name" ? sortDir() : null} onSort={() => toggleSort("name")}>
              Product
            </TableHead>
            <TableHead secondary>SKU</TableHead>
            <TableHead numeric secondary sortDirection={sortField() === "price" ? sortDir() : null} onSort={() => toggleSort("price")}>
              Price
            </TableHead>
            <TableHead numeric weight={0.7} sortDirection={sortField() === "stock" ? sortDir() : null} onSort={() => toggleSort("stock")}>
              Stock
            </TableHead>
            <TableHead minWidth={112}>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {() =>
            rows().length === 0 ? (
              <TableRow>
                <TableCell>No product matches this search.</TableCell>
              </TableRow>
            ) : (
              rows().map((product) => (
                <TableRow onPress={() => props.onOpen(product.sku)}>
                  <TableCell weight={2.2}>
                    <Link label={product.name} onPress={() => props.onOpen(product.sku)} />
                  </TableCell>
                  <TableCell mono secondary>{product.sku}</TableCell>
                  <TableCell numeric secondary>{money(product.price)}</TableCell>
                  <TableCell numeric weight={0.7}>{String(product.stock)}</TableCell>
                  <TableCell minWidth={112}>
                    <StatusBadge tone={productTone(product)}>{stockState(product)}</StatusBadge>
                  </TableCell>
                </TableRow>
              ))
            )
          }
        </TableBody>
      </Table>
    </ListPage>
  );
}

export function ProductDetailScreen(props: {
  product: Product;
  tab: DetailTab;
  onTabChange: (tab: DetailTab) => void;
  onEdit: () => void;
}) {
  const orders = () => ordersOf(props.product);
  const movements = () => movementsOf(props.product);

  return (
    <DetailPage
      title={props.product.name}
      action={<Button label="Edit product" icon="pencil" variant="primary" onPress={props.onEdit} />}
      activeTab={props.tab}
      onTabChange={(id) => props.onTabChange(id as DetailTab)}
      tabs={[
        { id: "overview", label: "Overview" },
        { id: "stock", label: "Stock" },
        { id: "orders", label: "Orders" },
      ]}
    >
      {() => {
        if (props.tab === "stock") {
          return (
            <Table accessibilityLabel={`Stock changes of ${props.product.name}`} minWidth={480} class="border-0">
              <TableHeader>
                <TableRow>
                  <TableHead weight={0.9}>Date</TableHead>
                  <TableHead weight={2}>Reason</TableHead>
                  <TableHead numeric weight={0.8}>Change</TableHead>
                  <TableHead numeric weight={0.8}>In stock</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements().map((row) => (
                  <TableRow>
                    <TableCell weight={0.9}>{row.date}</TableCell>
                    <TableCell weight={2}>{row.reason}</TableCell>
                    <TableCell numeric weight={0.8}>{row.change > 0 ? `+${row.change}` : String(row.change)}</TableCell>
                    <TableCell numeric weight={0.8}>{String(row.after)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          );
        }
        if (props.tab === "orders") {
          const list = orders();
          if (list.length === 0) {
            return (
              <EmptyState
                icon="package"
                title="No orders yet"
                description="Orders appear here when a customer buys this product."
              />
            );
          }
          return (
            <Table accessibilityLabel={`Orders with ${props.product.name}`} minWidth={520} class="border-0">
              <TableHeader>
                <TableRow>
                  <TableHead weight={0.9}>Order</TableHead>
                  <TableHead weight={0.9}>Date</TableHead>
                  <TableHead weight={1.6}>Customer</TableHead>
                  <TableHead numeric weight={0.7}>Units</TableHead>
                  <TableHead minWidth={100}>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((order) => (
                  <TableRow>
                    <TableCell mono weight={0.9}>{order.id}</TableCell>
                    <TableCell weight={0.9}>{order.date}</TableCell>
                    <TableCell weight={1.6}>{order.customer}</TableCell>
                    <TableCell numeric weight={0.7}>{String(order.quantity)}</TableCell>
                    <TableCell minWidth={100}>
                      <StatusBadge tone={order.state === "Shipped" ? "success" : "neutral"}>{order.state}</StatusBadge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          );
        }
        return (
          <KV
            items={[
              { label: "Status", value: <StatusBadge tone={productTone(props.product)}>{stockState(props.product)}</StatusBadge> },
              { label: "SKU", value: props.product.sku, mono: true },
              { label: "Category", value: props.product.category },
              { label: "Price", value: money(props.product.price), mono: true },
              { label: "Sold this month", value: `${props.product.sold} units` },
              { label: "Catalog note", value: props.product.note },
            ]}
          />
        );
      }}
    </DetailPage>
  );
}

export function ProductCreateScreen(props: {
  takenSkus: readonly string[];
  onCancel: () => void;
  onCreate: (product: Product) => void;
}) {
  const draft = signal<Draft>({ name: "", sku: "", category: "Tools", price: "", stock: "0" });
  const errors = signal<DraftErrors>({});

  const update = (key: keyof Draft, value: string) => {
    draft.set({ ...draft(), [key]: value });
    errors.set({ ...errors(), [key]: undefined });
  };

  const submit = () => {
    const nextErrors = validateDraft(draft(), props.takenSkus);
    errors.set(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    const d = draft();
    props.onCreate({
      name: d.name.trim(),
      sku: d.sku.trim(),
      category: d.category.trim() || "Tools",
      price: Number(d.price),
      stock: Number(d.stock),
      reorder: 10,
      sold: 0,
      note: "New in the catalog.",
    });
  };

  const failed = () => Object.values(errors()).some(Boolean);

  return (
    <FormPage
      title="New product"
      submitLabel="Create product"
      cancelLabel="Cancel"
      onSubmit={submit}
      onCancel={props.onCancel}
      feedback={failed() ? "Fix the marked fields, then create the product." : null}
    >
      <FormField label="Name" required error={errors().name}>
        <Input accessibilityLabel="Name" value={draft().name} invalid={Boolean(errors().name)} onChange={(v) => update("name", v)} />
      </FormField>
      <FormField label="SKU" required hint="Three letters, a dash and four digits." error={errors().sku}>
        <Input accessibilityLabel="SKU" value={draft().sku} invalid={Boolean(errors().sku)} onChange={(v) => update("sku", v.toUpperCase())} />
      </FormField>
      <FormField label="Category">
        <Input accessibilityLabel="Category" value={draft().category} onChange={(v) => update("category", v)} />
      </FormField>
      <FormField label="Price (USD)" required error={errors().price}>
        <Input accessibilityLabel="Price (USD)" value={draft().price} invalid={Boolean(errors().price)} onChange={(v) => update("price", v)} />
      </FormField>
      <FormField label="Stock" error={errors().stock}>
        <Input accessibilityLabel="Stock" value={draft().stock} invalid={Boolean(errors().stock)} onChange={(v) => update("stock", v)} />
      </FormField>
    </FormPage>
  );
}

export function ProductEditScreen(props: {
  product: Product;
  onCancel: () => void;
  onSave: (sku: string, next: Product) => void;
}) {
  const saved = signal<Draft>(draftOf(props.product));
  const draft = signal<Draft>(draftOf(props.product));
  const errors = signal<DraftErrors>({});

  const update = (key: keyof Draft, value: string) => {
    draft.set({ ...draft(), [key]: value });
    errors.set({ ...errors(), [key]: undefined });
  };

  const dirty = () => !sameDraft(draft(), saved());
  const failed = () => Object.values(errors()).some(Boolean);

  const submit = () => {
    const nextErrors = validateDraft(draft(), []);
    errors.set(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    const d = draft();
    const next: Product = {
      ...props.product,
      name: d.name.trim(),
      sku: d.sku.trim(),
      category: d.category.trim() || "Tools",
      price: Number(d.price),
      stock: Number(d.stock),
    };
    const nextSaved = draftOf(next);
    saved.set(nextSaved);
    draft.set(nextSaved);
    props.onSave(props.product.sku, next);
  };

  return (
    <FormPage
      title={`Edit ${saved().name}`}
      submitLabel="Save"
      cancelLabel={dirty() ? "Discard" : "Back"}
      onSubmit={submit}
      onCancel={() => {
        if (dirty()) {
          draft.set(saved());
          errors.set({});
        } else {
          props.onCancel();
        }
      }}
      feedback={
        failed()
          ? "Fix the marked fields, then save."
          : dirty()
            ? "Unsaved changes. Save them before you leave."
            : "Saved."
      }
    >
      <FormField label="Name" required error={errors().name}>
        <Input accessibilityLabel="Name" value={draft().name} invalid={Boolean(errors().name)} onChange={(v) => update("name", v)} />
      </FormField>
      <FormField label="SKU" hint="The SKU stays the same for the life of the product.">
        <Input accessibilityLabel="SKU" value={draft().sku} readonly />
      </FormField>
      <FormField label="Category">
        <Input accessibilityLabel="Category" value={draft().category} onChange={(v) => update("category", v)} />
      </FormField>
      <FormField label="Price (USD)" error={errors().price}>
        <Input accessibilityLabel="Price (USD)" value={draft().price} invalid={Boolean(errors().price)} onChange={(v) => update("price", v)} />
      </FormField>
      <FormField label="Stock" hint={`The shop reorders at ${props.product.reorder} units.`} error={errors().stock}>
        <Input accessibilityLabel="Stock" value={draft().stock} invalid={Boolean(errors().stock)} onChange={(v) => update("stock", v)} />
      </FormField>
      {() =>
        dirty() ? (
          <Text class="text-xs text-warning">Modified fields will update the shop catalog on save.</Text>
        ) : null
      }
    </FormPage>
  );
}

import type { StatusTone } from "@momoi-labs/kiso-nsh";

/** Official Tabi & Smoke hanko seal mark (matching `apps/kiso-gallery/src/templates/shop-mark.tsx`). */
const SEAL_PATH =
  "M336 1429 c-163 -12 -293 -143 -305 -307 -1 -20 -1 -765 0 -785 12 -165 142 -295 307 -307 20 -1 765 -1 785 0 165 12 295 142 307 307 1 20 1 765 0 785 -12 165 -142 295 -307 307 -18 1 -770 1 -787 0z m711 -256 c27 -7 107 -58 133 -84 29 -29 29 -54 1 -75 -18 -14 -22 -22 -38 -82 -50 -187 -108 -277 -199 -308 -48 -16 -66 -8 -92 42 -14 28 -19 34 -36 53 -21 23 -23 27 -20 33 1 5 11 6 24 4 58 -10 84 1 112 50 23 39 52 126 63 189 10 55 4 63 -42 56 -8 -1 -23 -3 -34 -5 -24 -2 -73 -9 -85 -12 -19 -3 -21 -7 -10 -20 20 -23 20 -31 -1 -67 -5 -10 -14 -26 -20 -36 -6 -11 -13 -24 -16 -28 -13 -22 -13 -24 0 -43 19 -28 20 -45 7 -67 -13 -22 -34 -27 -62 -15 -16 7 -19 6 -34 -10 -53 -55 -121 -93 -212 -118 -19 -6 -41 -11 -50 -12 -4 -1 -14 -2 -21 -4 -27 -5 -56 -4 -61 2 -6 7 -2 11 31 27 56 28 130 82 165 120 5 5 13 15 20 21 36 38 36 44 -5 59 -34 11 -44 16 -57 24 -68 44 11 79 119 53 33 -8 31 -9 51 44 22 57 23 56 -64 38 -13 -3 -33 -7 -42 -10 -10 -2 -26 -5 -36 -8 -49 -14 -64 -12 -97 11 -65 43 -81 94 -28 86 27 -4 84 -2 128 5 6 1 21 3 33 5 11 1 25 3 30 4 4 0 13 1 19 2 5 1 14 2 21 3 6 1 16 3 23 4 6 0 14 2 17 2 5 1 41 7 71 11 11 2 24 4 29 4 5 1 24 4 44 7 115 16 146 23 180 38 19 9 27 11 41 7z m133 -535 c34 -6 71 -17 75 -23 3 -3 3 -161 1 -163 -7 -7 -37 16 -70 54 -36 41 -59 62 -105 94 -36 25 -28 35 32 41 14 2 46 0 67 -3z m-414 -25 c21 -6 72 -26 100 -39 27 -12 37 -12 69 1 51 20 56 -8 14 -84 -44 -81 -121 -56 -199 63 -26 39 -29 55 -11 62 4 2 13 0 27 -3z m-223 -39 c35 -11 46 -20 76 -66 43 -65 65 -86 110 -108 40 -20 82 -31 137 -35 15 -1 31 -2 36 -3 18 -2 41 -1 83 4 67 7 72 13 60 65 -11 48 -10 62 2 61 5 0 4 1 30 -24 52 -48 66 -59 100 -77 88 -47 91 -101 7 -130 -6 -2 -12 -5 -14 -5 -7 -3 -403 -3 -410 0 -2 1 -11 4 -18 7 -115 42 -189 133 -227 277 -9 33 0 43 28 34z m-140 -12 c29 -15 42 -71 30 -126 -30 -140 -121 -220 -182 -160 -38 38 -28 100 23 141 47 37 84 82 101 123 7 19 9 21 16 23 4 2 6 1 12 -1z";

export const SHOP_SEAL_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 1460 1460">` +
  `<path transform="translate(0 1460) scale(1 -1)" fill="#000000" d="${SEAL_PATH}"/></svg>`;

export const SHOP_NAME = "Tabi & Smoke";
export const SHOP_SUBTITLE = "Ninja supply, back office";

export interface Product {
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  reorder: number;
  sold: number;
  note: string;
}

export const INITIAL_PRODUCTS: readonly Product[] = [
  { sku: "SHU-0406", name: "Shuriken, four point", category: "Throwing", price: 24, stock: 182, reorder: 60, sold: 96, note: "Pack of 6. Balanced by hand and tested on the shed door." },
  { sku: "KUN-0101", name: "Kunai, classic", category: "Tools", price: 18.5, stock: 64, reorder: 40, sold: 71, note: "Digs, pries and opens tins. The pocket knife of the trade." },
  { sku: "SMK-0303", name: "Smoke bomb, grey", category: "Vanishing", price: 12, stock: 0, reorder: 50, sold: 88, note: "Pack of 3. For a quick exit. Not for indoor meetings." },
  { sku: "GRP-0015", name: "Grappling hook, 15 m", category: "Climbing", price: 89, stock: 9, reorder: 20, sold: 23, note: "Folds flat. Rope included, nerve sold separately." },
  { sku: "TAB-0042", name: "Tabi boots, split toe", category: "Footwear", price: 54, stock: 31, reorder: 15, sold: 34, note: "Quiet on tile, gravel and the third stair that creaks." },
  { sku: "MIZ-0007", name: "Water shoes, mizugumo", category: "Footwear", price: 120, stock: 4, reorder: 5, sold: 7, note: "For crossing ponds. Works best when the pond is shallow." },
  { sku: "SUT-0021", name: "Night suit, midnight blue", category: "Apparel", price: 64, stock: 48, reorder: 20, sold: 29, note: "Darker than black after sunset. Machine wash, cold." },
];

export type StockLabel = "In stock" | "Low stock" | "Out of stock";

export function stockState(product: Product): StockLabel {
  if (product.stock === 0) return "Out of stock";
  if (product.stock <= product.reorder) return "Low stock";
  return "In stock";
}

export function productTone(product: Product): StatusTone {
  if (product.stock === 0) return "danger";
  if (product.stock <= product.reorder) return "neutral";
  return "success";
}

export function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

export interface MonthlyReport {
  id: string;
  month: string;
  period: string;
  prepared: string;
  start: number;
  days: number;
  orders: number;
  revenue: string;
  average: string;
  onTime: number;
}

export const REPORTS: readonly MonthlyReport[] = [
  { id: "2026-09", month: "September 2026", period: "1 to 30 September", prepared: "1 October", start: Date.UTC(2026, 8, 1), days: 30, orders: 312, revenue: "$18,420", average: "$59.04", onTime: 96 },
  { id: "2026-08", month: "August 2026", period: "1 to 31 August", prepared: "1 September", start: Date.UTC(2026, 7, 1), days: 31, orders: 286, revenue: "$16,390", average: "$57.31", onTime: 94 },
  { id: "2026-07", month: "July 2026", period: "1 to 31 July", prepared: "3 August", start: Date.UTC(2026, 6, 1), days: 31, orders: 241, revenue: "$13,105", average: "$54.38", onTime: 91 },
];

export type ShopRange = "7d" | "30d" | "90d";

export const SHOP_DAY_MS = 86_400_000;
export const SHOP_RETENTION_MS = 90 * SHOP_DAY_MS;
export const SHOP_NOW = Date.now();
const TODAY_UTC = Math.floor(SHOP_NOW / SHOP_DAY_MS) * SHOP_DAY_MS;

export interface DailySales {
  timestamp: number;
  label: string;
  orders: number;
  returns: number;
  throwing: number;
  footwear: number;
  vanishing: number;
}

export const DAILY_ACTIVITY: readonly DailySales[] = Array.from({ length: 91 }, (_, index) => {
  const ts = TODAY_UTC - (90 - index) * SHOP_DAY_MS;
  const iso = new Date(ts).toISOString().slice(5, 10);
  return {
    timestamp: ts,
    label: iso,
    orders: Math.round(8 + index / 30 + Math.sin(index / 4) * 3),
    returns: Math.round(1 + Math.cos(index / 3)),
    throwing: Math.round(210 + Math.sin(index / 9) * 30),
    footwear: Math.round(40 + Math.cos(index / 4) * 6),
    vanishing: Math.max(0, 90 - index),
  };
});

export function sliceRange(range: ShopRange): readonly DailySales[] {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  return DAILY_ACTIVITY.slice(DAILY_ACTIVITY.length - days);
}

export function filterActivity(from: number, to: number): readonly DailySales[] {
  const hits = DAILY_ACTIVITY.filter((s) => s.timestamp >= from && s.timestamp <= to);
  return hits.length > 0 ? hits : DAILY_ACTIVITY.slice(-2);
}

export function formatActivityDay(ts: number, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, month: "2-digit", day: "2-digit" }).format(ts);
  } catch {
    return new Date(ts).toISOString().slice(5, 10);
  }
}

export function soldByCategory(products: readonly Product[]) {
  const categories = [...new Set(products.map((p) => p.category))];
  return categories
    .map((category) => ({
      label: category,
      value: products.filter((p) => p.category === category).reduce((sum, p) => sum + p.sold, 0),
    }))
    .sort((a, b) => b.value - a.value);
}

const CUSTOMERS = ["Rin Quietstep", "Taro Nightwalk", "Mika Rooftop"];

export function ordersOf(product: Product) {
  if (product.sold === 0) return [];
  return CUSTOMERS.map((customer, index) => ({
    id: `#${4828 - index * 13 - ((product.sku.charCodeAt(0) + product.sku.charCodeAt(1)) % 9)}`,
    date: ["Sep 26", "Sep 22", "Sep 19"][index],
    customer,
    quantity: [2, 1, 3][index],
    state: index === 2 ? ("Returned" as const) : ("Shipped" as const),
  }));
}

export function movementsOf(product: Product) {
  if (product.sold === 0) {
    return [{ date: "Today", reason: "Opening stock", change: product.stock, after: product.stock }];
  }
  const orders = ordersOf(product);
  return [
    { date: "Sep 26", reason: `Order ${orders[0].id}`, change: -2, after: product.stock },
    { date: "Sep 19", reason: "Stock count", change: -1, after: product.stock + 2 },
    { date: "Sep 02", reason: "Delivery from the supplier", change: product.reorder, after: product.stock + 3 },
  ];
}

use super::super::Tone;

pub(crate) struct Product {
    pub(crate) name: &'static str,
    pub(crate) sku: &'static str,
    pub(crate) price: &'static str,
    pub(crate) category: &'static str,
    pub(crate) note: &'static str,
    pub(crate) stock: u64,
    pub(crate) reorder: u64,
    pub(crate) sold: u64,
}

impl Product {
    pub(crate) fn status(&self) -> (&'static str, Tone) {
        if self.stock == 0 {
            ("Out of stock", Tone::Danger)
        } else if self.stock <= self.reorder {
            ("Low stock", Tone::Neutral)
        } else {
            ("In stock", Tone::Success)
        }
    }
}

pub(crate) const PRODUCTS: [Product; 7] = [
    Product {
        name: "Shuriken, four point",
        sku: "SHU-0406",
        price: "$24.00",
        category: "Throwing",
        note: "Pack of 6. Balanced by hand and tested on the shed door.",
        stock: 182,
        reorder: 60,
        sold: 96,
    },
    Product {
        name: "Kunai, classic",
        sku: "KUN-0101",
        price: "$18.50",
        category: "Tools",
        note: "Digs, pries and opens tins. The pocket knife of the trade.",
        stock: 64,
        reorder: 40,
        sold: 71,
    },
    Product {
        name: "Smoke bomb, grey",
        sku: "SMK-0303",
        price: "$12.00",
        category: "Vanishing",
        note: "Pack of 3. For a quick exit. Not for indoor meetings.",
        stock: 0,
        reorder: 50,
        sold: 88,
    },
    Product {
        name: "Grappling hook, 15 m",
        sku: "GRP-0015",
        price: "$89.00",
        category: "Climbing",
        note: "Folds flat. Rope included, nerve sold separately.",
        stock: 9,
        reorder: 20,
        sold: 23,
    },
    Product {
        name: "Tabi boots, split toe",
        sku: "TAB-0042",
        price: "$54.00",
        category: "Footwear",
        note: "Quiet on tile, gravel and the third stair that creaks.",
        stock: 31,
        reorder: 15,
        sold: 34,
    },
    Product {
        name: "Water shoes, mizugumo",
        sku: "MIZ-0007",
        price: "$120.00",
        category: "Footwear",
        note: "For crossing ponds. Works best when the pond is shallow.",
        stock: 4,
        reorder: 5,
        sold: 7,
    },
    Product {
        name: "Night suit, midnight blue",
        sku: "SUT-0021",
        price: "$64.00",
        category: "Apparel",
        note: "Darker than black after sunset. Machine wash, cold.",
        stock: 48,
        reorder: 20,
        sold: 29,
    },
];

pub(crate) struct Month {
    pub(crate) id: &'static str,
    pub(crate) number: u32,
    pub(crate) length: u32,
    pub(crate) name: &'static str,
    pub(crate) period: &'static str,
    pub(crate) prepared: &'static str,
    pub(crate) days: [&'static str; 3],
    pub(crate) first: i32,
    pub(crate) orders: &'static str,
    pub(crate) revenue: &'static str,
    pub(crate) average: &'static str,
    pub(crate) on_time: u64,
}

pub(crate) const MONTHS: [Month; 3] = [
    Month {
        id: "2026-09",
        number: 9,
        length: 30,
        name: "September 2026",
        period: "1 to 30 September",
        prepared: "1 October",
        days: ["09-01", "09-15", "09-30"],
        first: 61,
        orders: "312",
        revenue: "$18,420",
        average: "$59.04",
        on_time: 96,
    },
    Month {
        id: "2026-08",
        number: 8,
        length: 31,
        name: "August 2026",
        period: "1 to 31 August",
        prepared: "1 September",
        days: ["08-01", "08-15", "08-30"],
        first: 31,
        orders: "286",
        revenue: "$16,390",
        average: "$57.31",
        on_time: 94,
    },
    Month {
        id: "2026-07",
        number: 7,
        length: 31,
        name: "July 2026",
        period: "1 to 31 July",
        prepared: "3 August",
        days: ["07-01", "07-15", "07-30"],
        first: 1,
        orders: "241",
        revenue: "$13,105",
        average: "$54.38",
        on_time: 91,
    },
];

use chrono::{Days, NaiveDate};
use std::borrow::Cow;

pub const PERIODS: [(&str, usize); 3] = [
    ("Last 7 days", 7),
    ("Last 30 days", 30),
    ("Last 90 days", 90),
];
pub const SALES: [&str; 2] = ["Orders", "Returns"];
pub const STOCK: [&str; 3] = ["Throwing", "Footwear", "Vanishing"];
pub const METHOD: &str = "Counts come from the order system at midnight UTC each day. An order counts as on time when it ships within two working days.";

#[derive(Clone, Debug)]
pub struct Record {
    pub name: String,
    pub sku: String,
    pub category: String,
    pub cents: u64,
    pub stock: u64,
    pub reorder: u64,
    pub sold: u64,
    pub note: Cow<'static, str>,
}

impl From<&Product> for Record {
    fn from(p: &Product) -> Self {
        Self {
            name: p.name.into(),
            sku: p.sku.into(),
            category: p.category.into(),
            cents: cents(p.price.trim_start_matches('$')).expect("catalog price"),
            stock: p.stock,
            reorder: p.reorder,
            sold: p.sold,
            note: p.note.into(),
        }
    }
}

impl Record {
    pub fn status(&self) -> (&'static str, Tone) {
        if self.stock == 0 {
            ("Out of stock", Tone::Danger)
        } else if self.stock <= self.reorder {
            ("Low stock", Tone::Neutral)
        } else {
            ("In stock", Tone::Success)
        }
    }

    pub fn price(&self) -> String {
        format!("${}", money(self.cents))
    }

    pub fn order_id(&self, index: usize) -> String {
        let sku = self.sku.as_bytes();
        format!(
            "#{}",
            4828 - index * 13 - usize::from((sku[0] + sku[1]) % 9)
        )
    }
}

pub fn money(cents: u64) -> String {
    format!("{}.{:02}", cents / 100, cents % 100)
}

pub fn cents(value: &str) -> Option<u64> {
    let (whole, fraction) = value.split_once('.').unwrap_or((value, ""));
    if !digits(whole) || fraction.len() > 2 || (value.contains('.') && !digits(fraction)) {
        return None;
    }
    let fraction = match fraction.len() {
        0 => 0,
        1 => fraction.parse::<u64>().ok()?.checked_mul(10)?,
        _ => fraction.parse().ok()?,
    };
    whole
        .parse::<u64>()
        .ok()?
        .checked_mul(100)?
        .checked_add(fraction)
}

pub fn digits(value: &str) -> bool {
    !value.is_empty() && value.bytes().all(|b| b.is_ascii_digit())
}

pub fn valid_sku(value: &str) -> bool {
    match value.as_bytes() {
        [a, b, c, b'-', rest @ ..] => {
            [a, b, c].into_iter().all(u8::is_ascii_uppercase)
                && rest.len() == 4
                && rest.iter().all(u8::is_ascii_digit)
        }
        _ => false,
    }
}

pub fn categories(products: &[Record]) -> Vec<(&str, u64)> {
    let mut categories = Vec::<(&str, u64)>::new();
    for product in products {
        if let Some((_, count)) = categories
            .iter_mut()
            .find(|(name, _)| *name == product.category)
        {
            *count += product.sold;
        } else if product.sold > 0 {
            categories.push((&product.category, product.sold));
        }
    }
    categories.sort_by_key(|&(_, count)| std::cmp::Reverse(count));
    categories
}

#[derive(Clone, Copy, Debug)]
pub struct Sample {
    pub date: NaiveDate,
    pub values: [u32; 3],
}

pub fn shop_samples(today: NaiveDate, stock: bool) -> Vec<Sample> {
    (0..=90)
        .map(|index| {
            let date = today - Days::new(90 - index);
            let i = index as f64;
            let values = if stock {
                [
                    (210. + (i / 9.).sin() * 30.).round() as u32,
                    (40. + (i / 4.).cos() * 6.).round() as u32,
                    90 - index as u32,
                ]
            } else {
                sales_values(8. + i / 30. + (i / 4.).sin() * 3., i)
            };
            Sample { date, values }
        })
        .collect()
}

fn sales_values(orders: f64, index: f64) -> [u32; 3] {
    [
        orders.round() as u32,
        (1. + (index / 3.).cos()).round() as u32,
        0,
    ]
}

impl Month {
    pub fn samples(&self) -> Vec<Sample> {
        let start = NaiveDate::from_ymd_opt(2026, self.number, 1).expect("report month");
        (0..self.length)
            .map(|index| {
                let i = f64::from(index);
                let average =
                    self.orders.parse::<f64>().expect("report total") / f64::from(self.length);
                Sample {
                    date: start + Days::new(u64::from(index)),
                    values: sales_values(average + (i / 2.).sin() * 3., i),
                }
            })
            .collect()
    }

    pub fn summary(&self) -> String {
        let shipping = if self.on_time >= 95 {
            "Shipping stayed above the 95% target for the whole month."
        } else {
            "Shipping fell below the 95% target this month."
        };
        format!(
            "The shop took {} orders for {} in revenue. {shipping}",
            self.orders, self.revenue
        )
    }
}

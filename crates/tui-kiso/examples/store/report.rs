use std::fmt::Write as _;
use std::fs::{self, OpenOptions};
use std::io::{self, Write as _};
use std::path::{Path, PathBuf};

use super::data::{Month, Record, METHOD};
use crate::html::escape;

pub fn export(month: &Month, products: &[Record]) -> io::Result<PathBuf> {
    write_report(&std::env::current_dir()?, month, products)
}

fn write_report(dir: &Path, month: &Month, products: &[Record]) -> io::Result<PathBuf> {
    let page = render(month, products);
    let prefix = format!("tabi-smoke-{}", month.id);
    let mut draft = dir.join(format!(".{prefix}-{}.part", std::process::id()));
    let mut attempt = 0;
    let mut file = loop {
        match OpenOptions::new().write(true).create_new(true).open(&draft) {
            Ok(file) => break file,
            Err(error) if error.kind() == io::ErrorKind::AlreadyExists && attempt < 100 => {
                attempt += 1;
                draft = dir.join(format!(".{prefix}-{}-{attempt}.part", std::process::id()));
            }
            Err(error) => return Err(error),
        }
    };
    let result = (|| {
        file.write_all(page.as_bytes())?;
        file.sync_all()?;
        drop(file);
        for index in 1..=1000 {
            let target = if index == 1 {
                format!("{prefix}.html")
            } else {
                format!("{prefix}-{index}.html")
            };
            let path = dir.join(target);
            match fs::hard_link(&draft, &path) {
                Ok(()) => return Ok(path),
                Err(error) if error.kind() == io::ErrorKind::AlreadyExists => continue,
                Err(error) => return Err(error),
            }
        }
        Err(io::Error::new(
            io::ErrorKind::AlreadyExists,
            "all report names are in use",
        ))
    })();
    let cleanup = fs::remove_file(draft);
    result.and_then(|path| cleanup.map(|()| path))
}

fn render(month: &Month, products: &[Record]) -> String {
    let title = format!("Tabi & Smoke, {}", month.name);
    let mut html = format!(
        r#"<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{title}</title><style>
        @page{{margin:16mm}}body{{margin:2rem auto;max-width:900px;padding:0 1rem;color:#222;font:14px/1.5 system-ui,sans-serif}}
        h1,h2,h3,p{{margin:.6em 0}}h1{{font-size:1.8em}}h2{{font-size:1.25em}}h3{{font-size:1em}}
        table{{width:100%;border-collapse:collapse}}th,td{{padding:.35rem .5rem;border-bottom:1px solid #aaa;text-align:left}}
        thead{{display:table-header-group}}tr,figure,dl,section:last-child{{break-inside:avoid}}h2,h3{{break-after:avoid}}
        figure,dd{{margin:0}}svg{{width:100%;height:auto}}dl{{display:flex;flex-wrap:wrap;gap:1.5em}}dt{{font-weight:600}}
        .num{{text-align:right;font-variant-numeric:tabular-nums}}.days{{columns:2;column-gap:1.5rem}}.days table{{break-inside:avoid}}
        @media(max-width:550px){{.days{{columns:1}}}}@media print{{body{{margin:0;padding:0}}}}
        </style><main><header><p>Shop report</p><h1>{title}</h1><p>Back office · {period} · prepared on {prepared}</p></header>
        <p>{intro}</p><section><h2>Summary</h2><dl><div><dt>Revenue</dt><dd>{revenue}</dd></div><div><dt>Orders</dt><dd>{orders}</dd></div>
        <div><dt>Average order</dt><dd>{average}</dd></div><div><dt>Shipped on time</dt><dd>{on_time}%</dd></div></dl></section>
        <section><h2>Sales</h2><h3>Orders per day</h3><p>Orders paid and returned each day of the month.</p>"#,
        title = escape(&title),
        period = escape(month.period),
        prepared = escape(month.prepared),
        intro = escape(&month.summary()),
        revenue = month.revenue,
        orders = month.orders,
        average = month.average,
        on_time = month.on_time,
    );
    let samples = month.samples();
    let max = samples
        .iter()
        .map(|sample| sample.values[0])
        .max()
        .unwrap_or(1)
        .max(1);
    html.push_str(r##"<figure><svg viewBox="0 0 640 160" role="img" aria-label="Daily orders (solid) and returns (dashed)"><path fill="none" stroke="#aaa" d="M26 10H625M26 70H625M26 130H625"/>"##);
    for series in 0..2 {
        let dash = if series == 0 {
            ""
        } else {
            r#" stroke-dasharray="5 3""#
        };
        write!(
            html,
            r##"<polyline fill="none" stroke="#222" stroke-width="1.5"{dash} points=""##
        )
        .unwrap();
        for (index, sample) in samples.iter().enumerate() {
            let x = 26. + index as f32 * 599. / (samples.len() - 1) as f32;
            let y = 130. - sample.values[series] as f32 * 120. / max as f32;
            write!(html, "{x:.1},{y:.1} ").unwrap();
        }
        html.push_str(r#""/>"#);
    }
    write!(html, r##"<g font-size="11" fill="#222"><text y="14">{max}</text><text y="134">0</text><text x="26" y="151">{}</text><text x="625" y="151" text-anchor="end">{}</text></g></svg>
        <figcaption>Orders (solid). Returns (dashed).</figcaption></figure><h3>Exact values</h3><div class="days">"##,
        samples[0].date.format("%m-%d"), samples[samples.len() - 1].date.format("%m-%d"),
    ).unwrap();
    for chunk in samples.chunks(samples.len().div_ceil(2)) {
        html.push_str("<table><thead><tr><th>Date</th><th class=num>Orders</th><th class=num>Returns</th></tr></thead><tbody>");
        for sample in chunk {
            write!(
                html,
                "<tr><td>{}</td><td class=num>{}</td><td class=num>{}</td></tr>",
                sample.date, sample.values[0], sample.values[1]
            )
            .unwrap();
        }
        html.push_str("</tbody></table>");
    }
    write!(html, "</div></section><section><h2>Shipping</h2><p>Orders shipped on time <strong>{}%</strong>. Target 95%.</p></section>", month.on_time).unwrap();
    html.push_str("<section><h2>Products</h2><h3>Products by units sold</h3><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th class=num>Price</th><th class=num>Sold</th><th>Stock</th></tr></thead><tbody>");
    let mut sold: Vec<_> = products.iter().collect();
    sold.sort_by_key(|p| std::cmp::Reverse(p.sold));
    for product in sold {
        write!(
            html, "<tr><td>{}</td><td>{}</td><td>{}</td><td class=num>{}</td><td class=num>{}</td><td>{}</td></tr>",
            escape(&product.name), escape(&product.sku), escape(&product.category), product.price(), product.sold, product.status().0,
        ).unwrap();
    }
    write!(
        html,
        "</tbody></table></section><section><h2>Method</h2><p>{METHOD}</p></section></main></html>"
    )
    .unwrap();
    html
}

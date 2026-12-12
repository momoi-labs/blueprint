use chrono::{DateTime, Days, NaiveDate, NaiveDateTime, NaiveTime, TimeZone, Utc};
use chrono_tz::{Tz, TZ_VARIANTS};
use tui_kiso::Field;

use super::data::{Sample, PERIODS};

#[derive(Clone, Copy)]
pub struct Range {
    pub days: usize,
    pub fixed: Option<(usize, usize)>,
    pub zone: Tz,
}

impl Default for Range {
    fn default() -> Self {
        let zone = std::env::var("TZ")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(chrono_tz::UTC);
        Self {
            days: 30,
            fixed: None,
            zone,
        }
    }
}

impl Range {
    pub fn bounds(self) -> (usize, usize) {
        self.fixed.unwrap_or((91 - self.days, 90))
    }

    pub fn preset(self) -> Option<usize> {
        PERIODS.iter().position(|&(_, days)| days == self.days)
    }

    pub fn labels(self, timeline: &[Sample]) -> [String; 2] {
        if let Some((first, last)) = self.fixed {
            let from = stamp(timeline[first].date).with_timezone(&self.zone);
            let to = stamp(timeline[last].date).with_timezone(&self.zone);
            [
                from.format("%F %T").to_string(),
                to.format("%F %T").to_string(),
            ]
        } else {
            [format!("now-{}d", self.days), "now".into()]
        }
    }

    pub fn draft(self, timeline: &[Sample]) -> [Field; 2] {
        let [from, to] = self.labels(timeline);
        [
            Field::text("From", "YYYY-MM-DD or now-30d").filled(&from),
            Field::text("To", "YYYY-MM-DD or now").filled(&to),
        ]
    }

    pub fn day(self, sample: &Sample, format: &str) -> String {
        stamp(sample.date)
            .with_timezone(&self.zone)
            .format(format)
            .to_string()
    }

    pub fn candidate(self, input: &str, timeline: &[Sample], end: bool) -> Option<DateTime<Utc>> {
        let today = timeline.last()?.date;
        let now = stamp(today) + chrono::TimeDelta::hours(12);
        let text = input.trim();
        if text == "now" {
            return Some(now);
        }
        if let Some(days) = relative_days(text) {
            return now.checked_sub_days(Days::new(days as u64));
        }
        let edge = if end {
            NaiveTime::from_hms_opt(23, 59, 59)?
        } else {
            NaiveTime::MIN
        };
        let local = NaiveDate::parse_from_str(text, "%F")
            .map(|date| date.and_time(edge))
            .or_else(|_| NaiveDateTime::parse_from_str(text, "%F %T"))
            .or_else(|_| NaiveDateTime::parse_from_str(text, "%F %H:%M"))
            .ok()?;
        self.zone
            .from_local_datetime(&local)
            .earliest()
            .map(|at| at.to_utc())
    }

    pub fn checked(
        mut self,
        fields: &[Field; 2],
        timeline: &[Sample],
    ) -> Result<Self, (usize, &'static str)> {
        let [from, to] = fields.each_ref().map(|f| f.value().trim());
        if let (Some(days), "now") = (relative_days(from), to) {
            if !(1..=90).contains(&days) {
                return Err((0, "Choose a range from 1 to 90 days."));
            }
            self.days = days;
            self.fixed = None;
            return Ok(self);
        }
        let start = self
            .candidate(from, timeline, false)
            .ok_or((0, "Enter a valid start date."))?;
        let end = self
            .candidate(to, timeline, true)
            .ok_or((1, "Enter a valid end date."))?;
        if start > end {
            return Err((0, "The start must come before the end."));
        }
        if start.date_naive() + Days::new(1) < timeline[0].date {
            return Err((0, "Choose a date in the last 90 days."));
        }
        if end.date_naive() > timeline[90].date + Days::new(1)
            || end.with_timezone(&self.zone).date_naive()
                > stamp(timeline[90].date)
                    .with_timezone(&self.zone)
                    .date_naive()
                    + Days::new(1)
        {
            return Err((1, "The end must be today or earlier."));
        }
        let first = timeline.partition_point(|sample| stamp(sample.date) < start);
        let after = timeline.partition_point(|sample| stamp(sample.date) <= end);
        if first >= after {
            return Err((1, "This range has no samples."));
        }
        self.fixed = Some((first, after - 1));
        Ok(self)
    }
}

pub fn stamp(day: NaiveDate) -> DateTime<Utc> {
    day.and_time(NaiveTime::MIN).and_utc()
}

fn relative_days(value: &str) -> Option<usize> {
    value.strip_prefix("now-")?.strip_suffix('d')?.parse().ok()
}

pub fn zones(query: &str, selected: Tz) -> Vec<(usize, Tz)> {
    let query = query.trim().to_ascii_lowercase();
    let mut matches: Vec<_> = TZ_VARIANTS
        .iter()
        .copied()
        .enumerate()
        .filter(|(_, zone)| {
            if query.is_empty() {
                [
                    selected,
                    chrono_tz::UTC,
                    chrono_tz::America::Sao_Paulo,
                    chrono_tz::America::New_York,
                    chrono_tz::Europe::London,
                    chrono_tz::Asia::Tokyo,
                ]
                .contains(zone)
            } else {
                zone.name().to_ascii_lowercase().contains(&query)
            }
        })
        .take(50)
        .collect();
    if query.is_empty() {
        matches.sort_by_key(|(_, zone)| *zone != selected);
    }
    matches
}

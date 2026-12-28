"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { money, pktDate, STATUS_LABEL, voucherStatus } from "@/lib/format";
import type { Voucher } from "@/lib/types";
import { Modal } from "./Modal";

type Metric = "claims" | "verified" | "savings";
const DAY = 86_400_000;

export function Dashboard({
  restaurantName,
  firstName,
  vouchers,
  reviewDates,
  liveOffers,
  now,
}: {
  restaurantName: string;
  firstName: string;
  vouchers: Voucher[];
  reviewDates: string[];
  liveOffers: number;
  now: number;
}) {
  const [days, setDays] = useState(7);
  const [metric, setMetric] = useState<Metric>("claims");
  const [detail, setDetail] = useState<number | null>(null);

  const inPeriod = useMemo(() => vouchers.filter((v) => Date.parse(v.issued_at) >= now - days * DAY), [vouchers, days, now]);
  const reviews = reviewDates.filter((d) => Date.parse(d) >= now - days * DAY).length;
  const verified = inPeriod.filter((v) => v.status === "verified");
  const savings = inPeriod.reduce((s, v) => s + (v.saving || 0), 0);

  const buckets = Math.min(days, 14);
  const span = days / buckets;
  const series = Array.from({ length: buckets }, (_, i) => {
    const from = now - (buckets - i) * span * DAY;
    const to = now - (buckets - i - 1) * span * DAY;
    const rows = inPeriod.filter((v) => {
      const t = Date.parse(v.issued_at);
      return t >= from && t < to;
    });
    const n = metric === "savings" ? rows.reduce((s, v) => s + (v.saving || 0), 0) : metric === "verified" ? rows.filter((v) => v.status === "verified").length : rows.length;
    return { n, from, rows };
  });
  const max = Math.max(1, ...series.map((x) => x.n));

  const cards: [string, string | number, string, string, string][] = [
    ["Restaurants", 1, "/business/restaurant", "View restaurant details", "⌂"],
    ["Discounts availed", inPeriod.length, "/business/discounts", "Explore all claims", "↗"],
    ["Verified discounts", verified.length, "/business/discounts", "View verified claims", "✓"],
    ["Diner savings", money(savings), "/business/discounts", "See savings breakdown", "₨"],
    ["Reviews posted", reviews, "/business/reviews", "Read and respond", "☆"],
    ["Live offers", liveOffers, "/business/offers", "Explore current offers", "%"],
  ];

  const d = detail != null ? series[detail] : null;
  const detailRows = d ? (metric === "verified" ? d.rows.filter((v) => v.status === "verified") : d.rows) : [];

  return (
    <section className="dashboard-refined">
      <div className="sectionhead">
        <div>
          <span className="label">{restaurantName}</span>
          <h2>Welcome, {firstName}.</h2>
        </div>
        <label className="dash-period">
          Reporting period
          <select aria-label="Reporting period" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                Last {n} days
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="dash-context">A clear view of your restaurant’s activity, with the details one click away.</p>
      <div className="dash-stats">
        {cards.map(([title, n, href, hint, icon]) => (
          <Link key={title} className="dash-card" href={href}>
            <span className="dash-cardtop">
              <span>{title}</span>
              <b>{icon}</b>
            </span>
            <strong>{n}</strong>
            <span className="dash-cardfoot">
              {hint}
              <b>→</b>
            </span>
          </Link>
        ))}
      </div>

      <div className="panel dash-chartpanel">
        <div className="dash-charthead">
          <div>
            <span className="label">YOUR ACTIVITY, OVER TIME</span>
            <h2>Discount activity</h2>
            <p>Daily totals · Pakistan time · Last {days} days</p>
          </div>
          <div className="dash-toggle" aria-label="Chart metric">
            {(
              [
                ["claims", "Claims"],
                ["verified", "Verified"],
                ["savings", "Savings"],
              ] as [Metric, string][]
            ).map(([k, t]) => (
              <button key={k} type="button" aria-pressed={metric === k} className={metric === k ? "active" : ""} onClick={() => setMetric(k)}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="dash-chart" role="group" aria-label={`${metric} activity chart`}>
          {series.map((x, i) => {
            const date = pktDate(new Date(x.from).toISOString(), { day: "numeric", month: "short" });
            const value = metric === "savings" ? money(x.n) : `${x.n} ${metric}`;
            return (
              <button key={i} type="button" className="dash-column" aria-label={`${date}: ${value}. Open details`} onClick={() => setDetail(i)}>
                <span className="dash-bararea">
                  <span className="dash-tooltip">
                    {date}
                    <br />
                    <strong>{value}</strong>
                  </span>
                  <span className="dash-actualbar" style={{ height: `${Math.max(3, (x.n / max) * 100)}%`, ["--delay" as string]: `${i * 25}ms` }}>
                    <span>{x.n ? (metric === "savings" ? money(x.n) : x.n) : ""}</span>
                  </span>
                </span>
                <small>{buckets <= 7 || i % 2 === 0 ? date : "·"}</small>
              </button>
            );
          })}
        </div>
        <div className="dash-chartfooter">
          <span>● {metric === "savings" ? "Savings (PKR)" : metric === "verified" ? "Verified discounts" : "Discount claims"}</span>
          <Link href="/business/discounts">View activity records →</Link>
        </div>
      </div>

      <div className="dash-lower">
        <div className="panel">
          <div className="dash-charthead">
            <h3>Recent activity</h3>
            <Link href="/business/discounts">View all →</Link>
          </div>
          {inPeriod.length ? (
            inPeriod.slice(0, 4).map((v) => {
              const status = voucherStatus(v, now);
              return (
                <Link key={v.id} className="dash-event" href={status === "awaiting" ? "/business/verify" : "/business/discounts"}>
                  <span className="dash-eventicon">{status === "verified" ? "✓" : "▣"}</span>
                  <span>
                    <strong>{v.diner_name}</strong>
                    <small>
                      {STATUS_LABEL[status]} · {pktDate(v.issued_at, { day: "numeric", month: "short" })}
                    </small>
                  </span>
                  <b>{v.saving ? money(v.saving) : "→"}</b>
                </Link>
              );
            })
          ) : (
            <p className="dash-empty">No discount activity in this period.</p>
          )}
        </div>
        <div className="panel dash-action">
          <span className="label">KEEP THINGS MOVING</span>
          <h3>Ready for your next diner?</h3>
          <p>Check a diner’s code, enter their bill and apply the saving in a few simple steps.</p>
          <Link className="primary" href="/business/verify">
            Verify a code →
          </Link>
        </div>
      </div>

      <Modal open={d != null} onClose={() => setDetail(null)}>
        {d && (
          <>
            <span className="label">ACTIVITY BREAKDOWN</span>
            <h2>{pktDate(new Date(d.from).toISOString(), { day: "numeric", month: "long" })}</h2>
            <p>
              {detailRows.length} claims · {money(detailRows.reduce((s, v) => s + (v.saving || 0), 0))} saved
            </p>
            {detailRows.length ? (
              detailRows.map((v) => (
                <div className="dash-event" key={v.id}>
                  <span>
                    <strong>{v.diner_name}</strong>
                    <small>{STATUS_LABEL[voucherStatus(v, now)]}</small>
                  </span>
                  <b>{v.saving ? money(v.saving) : "—"}</b>
                </div>
              ))
            ) : (
              <p>No activity in this interval.</p>
            )}
          </>
        )}
      </Modal>
    </section>
  );
}

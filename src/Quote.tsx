import React from "react";
import { CakeSlice, Printer } from "lucide-react";
export function Quote({ order: o, b, close }: any) {
  const money = (n: number) =>
    "₹" +
    n.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const pending = ["Enquiry", "Pending confirmation"].includes(o.status);
  const publicDetails =
    o.source === "WhatsApp"
      ? o.detail
          .split("\n")
          .filter(
            (line: string) =>
              !/^(?:Delivery|Pickup|डिलीवरी|पिकअप) • /.test(line),
          )
          .map((line: string) =>
            line
              .replace(/ — ₹[\d,.]+$/, "")
              .replace(/ \((?:Delivery|डिलीवरी) ₹[\d,.]+\)$/, ""),
          )
          .join("\n")
      : o.detail;
  return (
    <div className="quotePage" data-theme={b.theme}>
      <div className="quoteBrand">
        {b.logo ? (
          <img src={b.logo} width="54" alt="" />
        ) : (
          <CakeSlice size={35} />
        )}
        <div>
          <h3>{b.name}</h3>
          {b.city}
          {b.phone && " · +91 " + b.phone}
        </div>
      </div>
      <div className="row">
        <small>{pending ? "Price estimate" : "Order summary"}</small>
        <b>{o.ref || o.status}</b>
      </div>
      <div className="quoteWho">
        <div>
          Prepared for<b>{o.name}</b>
        </div>
        <div>
          Requested date
          <b>
            {new Date(o.date + "T00:00:00Z").toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            })}
            {o.time ? " · " + o.time + " IST" : ""}
          </b>
        </div>
      </div>
      <h4>{o.product || "Order details"}</h4>
      <pre>{publicDetails || "Please check the details with the bakery."}</pre>
      <div className="checkoutTotals">
        <div>
          <span>{pending ? "Estimated total" : "Order value"}</span>
          {money(o.amount)}
        </div>
        <div>
          <span>Recorded advance</span>
          {money(o.paid)}
        </div>
        <div>
          <b>{pending ? "Estimated balance" : "Balance"}</b>
          <b>{money(o.amount - o.paid)}</b>
        </div>
      </div>
      <p>
        {pending
          ? "This estimate does not reserve a slot. Please confirm the details and final price with the bakery."
          : "Current status · " +
            o.status +
            ". Please contact us about any changes."}{" "}
        Check allergens directly with the baker. This document is not a tax
        invoice or payment receipt.
      </p>
      <div className="tabs">
        <button onClick={close}>Back</button>
        <button className="primary" onClick={() => window.print()}>
          <Printer size={16} />
          Print / Save PDF
        </button>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import QR from "qrcode";
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const support = "bakeflowindia@gmail.com";
export function MerchantSetup({ api, all, reload }: any) {
  const [config, setConfig] = useState<any>(),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  const pending = all.filter((a: any) => a.invoice?.status === "submitted");
  const refresh = () =>
    api("merchant")
      .then(setConfig)
      .catch((e: any) => setNote(String(e)));
  useEffect(() => {
    refresh();
  }, []);
  async function update(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const x = Object.fromEntries(new FormData(f));
    const enabled = x.enabled === "on";
    if (
      !confirm(
        enabled
          ? "Enable real payment requests to " +
              x.vpa +
              "? Check your bank's registered payee name first."
          : "Pause new payment requests? Previously sent QR codes cannot be recalled.",
      )
    )
      return;
    setBusy(true);
    setNote("");
    try {
      await api("merchant-save", {
        ...x,
        version: config.version,
        enabled,
        verified: x.verified === "on",
      });
      setNote(
        enabled
          ? "UPI collection enabled. Verify each credit in your bank."
          : "New payment requests paused.",
      );
      await refresh();
    } catch (e) {
      setNote(String(e));
    } finally {
      (f.elements.namedItem("password") as HTMLInputElement).value = "";
      setBusy(false);
    }
  }
  return (
    <section className="panel billingPanel">
      <small>Membership payments</small>
      <h3>
        {config?.enabled
          ? "UPI collection on"
          : config
            ? "UPI collection off"
            : "Checking collection settings…"}
      </h3>
      <p>
        {pending.length} awaiting bank verification · {support}
      </p>
      <details>
        <summary>Merchant settings</summary>
        <p>
          Use only a bank-approved business UPI ID. Confirm the receiving name
          in your bank app. Do not enter a UPI PIN, OTP, or bank password.
        </p>
        {config && (
          <form key={config.version} onSubmit={update}>
            <label>
              Merchant UPI ID
              <input
                name="vpa"
                maxLength={192}
                defaultValue={config.vpa || ""}
                autoComplete="off"
              />
            </label>
            <label>
              Confirm merchant UPI ID
              <input name="confirmVpa" autoComplete="off" maxLength={192} />
            </label>
            <label>
              Registered payee name
              <input
                name="payee"
                maxLength={60}
                defaultValue={config.payee || ""}
              />
            </label>
            <label>
              Cancellation and refund policy
              <textarea
                name="policy"
                maxLength={1600}
                rows={5}
                defaultValue={config.policy || ""}
                placeholder="Explain eligibility, cancellations, time limits, the refund process and how to reach IcingDesk."
              />
            </label>
            <label>
              <input type="checkbox" name="verified" /> I verified that this UPI
              ID belongs to IcingDesk’s merchant account and reviewed the policy.
            </label>
            <label>
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={config.enabled}
              />{" "}
              Enable live UPI requests
            </label>
            <label>
              Platform admin password
              <input
                type="password"
                required
                name="password"
                maxLength={128}
                autoComplete="current-password"
              />
            </label>
            <button disabled={busy} className="primary">
              Save payment settings
            </button>
          </form>
        )}
      </details>
      {pending.map((a: any) => (
        <Review key={a.invoice.id} {...{ a, api, reload }} />
      ))}
      {note && <p role="status">{note}</p>}
    </section>
  );
}
function Review({ a, api, reload }: any) {
  const bill = a.invoice;
  const [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <details>
      <summary>
        {a.b.name} · {money(bill.amount)} · Review
      </summary>
      <p>
        {a.slug} · {bill.plan} · {bill.id}
      </p>
      <p>
        Reported UPI reference <strong>{bill.reference}</strong> to{" "}
        {bill.merchant.vpa}
      </p>
      <p>
        Compare the reference, date, recipient and amount with your bank
        statement. A screenshot alone cannot verify a transfer.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const x = Object.fromEntries(new FormData(e.currentTarget));
          const decision = (
            e.nativeEvent as SubmitEvent
          ).submitter?.getAttribute("value");
          if (
            !decision ||
            !confirm(
              decision === "approve"
                ? "Confirm the bank credit and grant one month?"
                : "Return the reference to the bakery for review?",
            )
          )
            return;
          setBusy(true);
          try {
            await api("review-payment", {
              ...x,
              bankVerified: x.bankVerified === "on",
              amount: Number(x.amount),
              decision,
              slug: a.slug,
              revision: a.revision,
              invoice: bill.id,
            });
            await reload();
          } catch (e) {
            setErr(String(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Reference from bank
          <input name="reference" inputMode="numeric" maxLength={12} />
        </label>
        <label>
          Credited amount (₹)
          <input
            name="amount"
            inputMode="decimal"
            type="number"
            min="0"
            step="0.01"
          />
        </label>
        <label>
          <input type="checkbox" name="bankVerified" /> Credit received in
          IcingDesk’s account
        </label>
        <button value="approve" disabled={busy} className="primary">
          Verify and extend
        </button>
        <label>
          Reason for rejection
          <input name="reason" maxLength={240} />
        </label>
        <button value="reject" disabled={busy}>
          Reject reference
        </button>
        {err && <p role="alert">{err}</p>}
      </form>
    </details>
  );
}
export function Membership({ a, api, amount }: any) {
  const i = a.invoice,
    m = a.merchant;
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [qr, setQR] = useState("");
  const pending = i?.status === "issued";
  const valid = pending && m?.version === i.merchant.version;
  const uri = valid
    ? "upi://pay?pa=" +
      encodeURIComponent(i.merchant.vpa) +
      "&pn=" +
      encodeURIComponent(i.merchant.payee) +
      "&tr=" +
      i.id +
      "&am=" +
      i.amount.toFixed(2) +
      "&cu=INR&tn=" +
      encodeURIComponent("IcingDesk " + i.id)
    : "";
  useEffect(() => {
    let live = true;
    setQR("");
    if (uri)
      QR.toDataURL(uri, { width: 512, margin: 4, errorCorrectionLevel: "M" })
        .then((v) => live && setQR(v))
        .catch(() => setErr("QR unavailable. Contact IcingDesk."));
    return () => {
      live = false;
    };
  }, [uri]);
  async function send(op: string, x: any) {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      await api(op, {
        ...x,
        slug: a.slug,
        revision: a.revision,
        invoice: i?.id,
      });
      location.reload();
    } catch (e) {
      setErr(String(e));
      setBusy(false);
    }
  }
  if (!a.approved || !amount) return null;
  const canStart =
    m && (!a.expiry || Date.parse(a.expiry) - Date.now() <= 7 * 86400000);
  return (
    <div className="billingPanel">
      {pending ? (
        <>
          <h4>
            {i.plan} · {money(i.amount)} for one month
          </h4>
          <p>Request {i.id}</p>
          {valid ? (
            <>
              <p>
                Pay {i.merchant.payee} at <b>{i.merchant.vpa}</b>. Stop if the
                name or amount in your UPI app differs.
              </p>
              {qr && (
                <img
                  className="payQr"
                  src={qr}
                  alt="IcingDesk membership UPI QR"
                />
              )}
              <a className="primary" href={uri}>
                Open UPI app
              </a>
            </>
          ) : (
            <p>
              Payment details changed. Do not pay using an old code. If already
              paid, send the reference below.
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send("payment-reference", {
                reference: new FormData(e.currentTarget).get("reference"),
                paid: true,
              });
            }}
          >
            <label>
              12-digit UPI reference
              <input
                required
                name="reference"
                inputMode="numeric"
                maxLength={12}
                pattern="[0-9]{12}"
              />
            </label>
            <label>
              <input required type="checkbox" /> My bank shows a successful
              payment.
            </label>
            <button className="primary" disabled={busy}>
              Submit for bank verification
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                confirm(
                  "Only cancel an unpaid request. Have you confirmed that no money was sent?",
                ) && send("void-invoice", { unpaid: true })
              }
            >
              Cancel unpaid request
            </button>
          </form>
        </>
      ) : i?.status === "submitted" ? (
        <p role="status">
          Awaiting bank verification · {i.id}. Please don’t pay again.
        </p>
      ) : (
        <>
          {i?.status === "rejected" && (
            <p role="alert">
              Reference rejected · {i.reason}. If debited, contact IcingDesk
              before paying again.
            </p>
          )}
          {canStart ? (
            <details>
              <summary>Pay {money(amount)} by UPI</summary>
              <p>
                One month of {a.plan}. No automatic deductions. Access extends
                after IcingDesk verifies the credit. Contact {support} for help.
              </p>
              <h4>Cancellation and refunds</h4>
              <p className="policyText">{m.policy}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send("invoice", { version: m.version, accept: true });
                }}
              >
                <label>
                  <input type="checkbox" required /> I accept the payment and
                  refund terms above.
                </label>
                <button className="primary" disabled={busy}>
                  Create payment request
                </button>
              </form>
            </details>
          ) : !m ? (
            <p>Online collection is off. Contact IcingDesk for plan details.</p>
          ) : (
            <p>Renewals open seven days before expiry.</p>
          )}
        </>
      )}
      <PaymentHistory receipts={a.receipts} />
      {err && <p role="alert">{err}</p>}
    </div>
  );
}

export function PaymentHistory({ receipts }: any) {
  if (!receipts?.length) return null;
  return (
    <details>
      <summary>UPI history</summary>
      {receipts
        .slice()
        .reverse()
        .map((r: any) => (
          <section key={r.id}>
            <p>
              <b>
                {r.status === "approved"
                  ? "Payment verified"
                  : "Reference rejected"}
              </b>{" "}
              · {money(r.amount)} · {r.reviewed}
            </p>
            <p>
              {r.id} · {r.plan} · UPI {r.reference}
            </p>
            <p>{r.through ? "Valid through " + r.through : r.reason}</p>
          </section>
        ))}
    </details>
  );
}

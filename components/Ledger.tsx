import { useState } from "react";
import { calendar, dollars, statement, payOff, type Save } from "@/game/calls";
import { Badge } from "./Identity";
import { cue } from "./AudioScene";

export function Ledger({
  save: s,
  update,
  close,
}: {
  save: Save;
  update: (s: Save) => void;
  close: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const { payment, payoff, warning } = statement(s);
  const { dueDay, principal, bankrupt } = s.loan;
  const date = calendar(dueDay || 1);
  return (
    <div
      className="ledger"
      role="dialog"
      aria-modal="true"
      aria-label="Company ledger"
    >
      <section className="paper">
        <h2>
          <Badge profile={s.profile} />
          {s.profile.company}
        </h2>
        {bankrupt ? (
          <>
            <b className="dueSoon">Bankruptcy · Game over</b>
            <p>
              You couldn&apos;t make the {dollars(payment)} payment. The bank
              has taken the business and its vehicles.
            </p>
            <button className="wood" onClick={close}>
              Main menu
            </button>
          </>
        ) : (
          <>
            {principal > 0 ? (
              <>
                <p>
                  Payment date　
                  <b>
                    {date.season} {date.date}, Year {date.year}
                  </b>
                </p>
                <p className={warning ? "dueSoon" : ""}>
                  Amount due　<b>{dollars(payment)}</b>
                </p>
                <button
                  className="wood"
                  disabled={Math.round(s.cash * 100) < payoff}
                  onClick={() => {
                    if (!confirm) setConfirm(true);
                    else {
                      cue("cash");
                      update(payOff(s));
                      setConfirm(false);
                    }
                  }}
                >
                  {confirm
                    ? "Confirm full payment · " + dollars(payoff)
                    : "Pay off early"}
                </button>
              </>
            ) : (
              <b>Paid in full</b>
            )}
            <button className="wood" onClick={close}>
              {confirm ? "Cancel" : "Back"}
            </button>
          </>
        )}
      </section>
    </div>
  );
}

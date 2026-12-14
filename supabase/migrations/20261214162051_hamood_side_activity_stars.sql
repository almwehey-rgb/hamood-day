-- Preserve the one-entry-per-source rule. Only dated one-off activities
-- issued by the application can earn more than one star in a single entry.
alter table hamood_day.ledger
  drop constraint ledger_check,
  add constraint ledger_check check (
    (kind='earn' and (
      amount=1 or (
        amount between 2 and 5
        and source ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}_once-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      )
    ))
    or (kind='redeem' and amount<0)
    or (kind='refund' and amount>0)
    or (kind='correction' and abs(amount)=1 and length(reason)>0)
  );

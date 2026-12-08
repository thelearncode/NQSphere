const MONEY = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

/** An amount in Australian dollars: "$110.00". */
export const money = (amount: number) => MONEY.format(amount);

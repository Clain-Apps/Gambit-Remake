export type Contract = {
  weeklyPay: number;
  // Weeks left after the current one, so 0 means this is the final week.
  weeksRemaining: number;
};

export type RequestedContract = {
  weeklyPay: number;
  numberOfWeeks: number;
};

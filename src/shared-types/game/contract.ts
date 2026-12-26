export type Contract = {
  weeklyPay: number;
  // Weeks left after the current one, so 0 means this is the final week.
  weeksRemaining: number;
  // This many of the last weeks were paid for in advance, with the job they were kept for.
  weeksPaidAhead?: number;
};

export type RequestedContract = {
  weeklyPay: number;
  numberOfWeeks: number;
};

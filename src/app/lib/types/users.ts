export type AccountTheme = "light" | "dark" | "system";
export type SubscriptionInterval = "month" | "year";

export interface UserInterface {
  id: string;
  name: string;
  email: string;
  password?: string;
  theme?: AccountTheme;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  subscriptionStatus?: string | null;
  subscriptionInterval?: SubscriptionInterval | null;
  trialEndsAt?: Date | null;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  trialUsed?: boolean;
  dateCreated: Date;
  dateUpdated: Date;
}

//TODO: Use Zod to build this user interface & enforce validation rules

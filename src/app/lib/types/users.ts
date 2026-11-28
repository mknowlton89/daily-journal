export type AccountTheme = "light" | "dark" | "system";

export interface UserInterface {
  id: string;
  name: string;
  email: string;
  password?: string;
  theme?: AccountTheme;
  dateCreated: Date;
  dateUpdated: Date;
}

//TODO: Use Zod to build this user interface & enforce validation rules

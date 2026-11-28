// Shared types. Change these together with docs/data-model.md so every branch agrees.

export type Role = "Doctor" | "Patient";

export type Risk = "High risk" | "Moderate" | "On track";

export type Patient = {
  name: string;
  initials: string;
  age: number;
  condition: string;
  day: number;
  language: string;
  risk: Risk;
  adherence: number;
  color: string;
};

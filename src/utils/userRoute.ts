import { LoginResponse, UserType } from "../navigation/types";

const PRACTICE_ROLES = new Set(["adviser", "paraplanner", "clientservices"]);

// Lower case, letters only: "Client Services" -> "clientservices"
export const normaliseKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z]/g, "");

// Trimmed role, or null when the server sent none
export const parseUserRole = (role: unknown): string | null => {
  if (typeof role !== "string") return null;
  const trimmed = role.trim();
  return trimmed || null;
};

export const getUserType = (role: string | null): UserType =>
  role && PRACTICE_ROLES.has(normaliseKey(role)) ? "practice" : "client";

// Root stack route for a client account type
export const getClientRoute = (accountType: string) =>
  accountType === "Family Group" ? "Family" : "Other";

// Root stack route a user lands on after login
export const getHomeRoute = (login: LoginResponse) =>
  login.userType === "practice" ? "Adviser" : getClientRoute(login.accountType);

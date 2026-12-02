import Constants from "expo-constants";
import {
  AccountsSummary,
  AdviserAccount,
  AdviserFinancialYear,
  BadgeCounts,
  InvestmentOverview,
  JobPhase,
  JobStage,
  JobSummary,
} from "../navigation/types";
import { normaliseKey } from "./userRoute";

const apiBaseUrl = Constants.expoConfig?.extra?.apiBaseUrl as string;

// GET /AdviserDashboard/BadgeCounts isn't built yet. Until it is, no badges are shown.
const BADGE_COUNTS_ENABLED = false;

const getAdviserJson = async (authToken: string, path: string): Promise<any> => {
  const response = await fetch(`${apiBaseUrl}/AdviserDashboard/${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${authToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`AdviserDashboard/${path} failed: ${response.status}`);
  }

  return response.json();
};

const toNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const toNullableNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const PHASES: Record<string, JobPhase> = {
  notstarted: "notStarted",
  inprogress: "inProgress",
  lodged: "lodged",
};

// The server types phase as a free string, so accept "NotStarted", "not_started" etc.
const parsePhase = (stage: any): JobPhase | null => {
  const phase = PHASES[normaliseKey(String(stage?.phase ?? ""))] ?? null;
  if (!phase) {
    console.warn(`Job stage ${stage?.code} has unknown phase "${stage?.phase}"`);
  }
  return phase;
};

const parseFinancialYear = (fy: any): AdviserFinancialYear | null =>
  fy && fy.id != null ? { id: Number(fy.id), label: String(fy.label ?? "") } : null;

export const normaliseJobSummary = (data: any): JobSummary => ({
  financialYear: parseFinancialYear(data?.financialYear),
  availableFinancialYears: (data?.availableFinancialYears ?? [])
    .map(parseFinancialYear)
    .filter(Boolean) as AdviserFinancialYear[],
  stages: (data?.stages ?? []).map(
    (stage: any): JobStage => ({
      code: String(stage.code),
      name: String(stage.name ?? stage.code),
      phase: parsePhase(stage),
      sortOrder: toNumber(stage.sortOrder),
    })
  ),
  jobTypes: (data?.jobTypes ?? []).map((jobType: any) => ({
    jobTypeName: String(jobType.jobTypeName ?? ""),
    stageCounts: jobType.stageCounts ?? {},
    total: toNumber(jobType.total),
  })),
});

// No year: the year the server treats as current
export const getJobSummary = async (
  authToken: string,
  financialYearId?: number
): Promise<JobSummary> => {
  const path =
    financialYearId != null ? `JobSummary/${financialYearId}` : "JobSummary";
  return normaliseJobSummary(await getAdviserJson(authToken, path));
};

export const getInvestmentOverview = async (
  authToken: string
): Promise<InvestmentOverview> => {
  const data = await getAdviserJson(authToken, "InvestmentOverview");
  return {
    asAtDate: data?.asAtDate ?? null,
    fundsUnderManagement: toNumber(data?.fundsUnderManagement),
    portfolioClients: toNumber(data?.portfolioClients),
    averageBalance: toNumber(data?.averageBalance),
    entityTypes: (data?.entityTypes ?? []).map((item: any) => ({
      entityType: String(item.entityType ?? ""),
      clientCount: toNumber(item.clientCount),
      totalBalance: toNumber(item.totalBalance),
      averageBalance: toNumber(item.averageBalance),
    })),
    portfolioChecks: (data?.portfolioChecks ?? []).map((item: any) => ({
      checkKey: String(item.checkKey ?? ""),
      label: String(item.label ?? ""),
      clientCount: toNumber(item.clientCount),
    })),
    topTenInvestments: (data?.topTenInvestments ?? []).map((item: any) => ({
      investmentCode: String(item.investmentCode ?? ""),
      investmentName: item.investmentName || null,
      marketValue: toNumber(item.marketValue),
      clientCount: toNumber(item.clientCount),
      averageValue: toNumber(item.averageValue),
    })),
  };
};

export const getAdviserAccounts = async (
  authToken: string
): Promise<AccountsSummary> => {
  const data = await getAdviserJson(authToken, "AccountsSummary");
  return {
    totalAccounts: toNumber(data?.totalAccounts),
    fundsUnderManagement: toNumber(data?.fundsUnderManagement),
    filters: (data?.filters ?? []).map((filter: any) => ({
      key: String(filter.key ?? ""),
      label: String(filter.label ?? ""),
      count: toNumber(filter.count),
    })),
    items: (data?.items ?? []).map(
      (item: any): AdviserAccount => ({
        accountId: String(item.accountId),
        accountCode: String(item.accountCode ?? ""),
        accountName: String(item.accountName ?? ""),
        accountType: String(item.accountType ?? ""),
        clientNames: item.clientNames || null,
        balance: toNullableNumber(item.balance),
        cashBalance: toNullableNumber(item.cashBalance),
        lastViewedAt: item.lastViewedAt || null,
        practiceId: item.practiceId ?? null,
        practiceName: item.practiceName ?? null,
      })
    ),
  };
};

// Records the visit for Recently viewed. Never awaited by the UI; failures are only logged.
export const markAccountViewed = async (
  authToken: string,
  accountId: string
): Promise<void> => {
  try {
    const ok = await getAdviserJson(
      authToken,
      `ViewAccount/${encodeURIComponent(accountId)}`
    );
    if (ok !== true) console.warn("ViewAccount returned", ok);
  } catch (error) {
    console.warn("Failed to mark account viewed:", error);
  }
};

export const getBadgeCounts = async (
  authToken: string
): Promise<BadgeCounts | null> => {
  if (!BADGE_COUNTS_ENABLED) return null;

  try {
    const data = await getAdviserJson(authToken, "BadgeCounts");
    return {
      unreadNotifications: toNumber(data?.unreadNotifications),
      unansweredQueries: toNumber(data?.unansweredQueries),
      unreadInbox: toNumber(data?.unreadInbox),
    };
  } catch (error) {
    console.warn("Failed to load badge counts:", error);
    return null;
  }
};

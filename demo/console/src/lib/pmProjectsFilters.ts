import dayjs, { type Dayjs } from "dayjs";
import type { DashQuickFilterValue } from "../components/DashQuickFilter";
import {
  PM_FY_DEFAULT,
  type PmFiscalYear,
  type PmHealth,
  type PmProjectStatus,
  type PmQuarter,
} from "../mock/pm";

const KEY = "demo-pm-projects-filters";

export type PmProjectsFilterDraft = {
  keyword: string;
  quarter: "" | PmQuarter;
  health: "" | PmHealth;
  range: [Dayjs, Dayjs] | null;
};

export type PmProjectsFilterSnapshot = {
  fy: PmFiscalYear;
  draft: {
    keyword: string;
    quarter: "" | PmQuarter;
    health: "" | PmHealth;
    range: [string, string] | null;
  };
  applied: {
    keyword: string;
    quarter: "" | PmQuarter;
    health: "" | PmHealth;
    range: [string, string] | null;
  };
  quick: DashQuickFilterValue;
  statusTab: "" | PmProjectStatus;
  openBoardOnly: boolean;
};

const EMPTY_DRAFT: PmProjectsFilterDraft = { keyword: "", quarter: "", health: "", range: null };
const EMPTY_QUICK: DashQuickFilterValue = { owner: [], source: [], urgency: [] };

function serializeDraft(draft: PmProjectsFilterDraft) {
  return {
    keyword: draft.keyword,
    quarter: draft.quarter,
    health: draft.health,
    range: draft.range
      ? ([draft.range[0].format("YYYY-MM-DD"), draft.range[1].format("YYYY-MM-DD")] as [string, string])
      : null,
  };
}

function parseDraft(raw: PmProjectsFilterSnapshot["draft"] | undefined): PmProjectsFilterDraft {
  if (!raw || typeof raw !== "object") return { ...EMPTY_DRAFT };
  const range =
    Array.isArray(raw.range) && raw.range.length === 2 && raw.range[0] && raw.range[1]
      ? ([dayjs(raw.range[0]), dayjs(raw.range[1])] as [Dayjs, Dayjs])
      : null;
  if (range && (!range[0].isValid() || !range[1].isValid())) {
    return {
      keyword: typeof raw.keyword === "string" ? raw.keyword : "",
      quarter: (raw.quarter as "" | PmQuarter) || "",
      health: (raw.health as "" | PmHealth) || "",
      range: null,
    };
  }
  return {
    keyword: typeof raw.keyword === "string" ? raw.keyword : "",
    quarter: (raw.quarter as "" | PmQuarter) || "",
    health: (raw.health as "" | PmHealth) || "",
    range,
  };
}

function parseQuick(raw: DashQuickFilterValue | undefined): DashQuickFilterValue {
  if (!raw || typeof raw !== "object") return { ...EMPTY_QUICK };
  return {
    owner: Array.isArray(raw.owner) ? raw.owner.filter((x) => typeof x === "string") : [],
    source: Array.isArray(raw.source) ? raw.source.filter((x) => typeof x === "string") : [],
    urgency: Array.isArray(raw.urgency) ? raw.urgency.filter((x) => typeof x === "string") : [],
  };
}

export function loadPmProjectsFilters(): {
  fy: PmFiscalYear;
  draft: PmProjectsFilterDraft;
  applied: PmProjectsFilterDraft;
  quick: DashQuickFilterValue;
  statusTab: "" | PmProjectStatus;
  openBoardOnly: boolean;
} {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      return {
        fy: PM_FY_DEFAULT,
        draft: { ...EMPTY_DRAFT },
        applied: { ...EMPTY_DRAFT },
        quick: { ...EMPTY_QUICK },
        statusTab: "",
        openBoardOnly: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PmProjectsFilterSnapshot>;
    const fy = parsed.fy === "FY2025" || parsed.fy === "FY2026" ? parsed.fy : PM_FY_DEFAULT;
    return {
      fy,
      draft: parseDraft(parsed.draft),
      applied: parseDraft(parsed.applied),
      quick: parseQuick(parsed.quick),
      statusTab: (parsed.statusTab as "" | PmProjectStatus) || "",
      openBoardOnly: Boolean(parsed.openBoardOnly),
    };
  } catch {
    return {
      fy: PM_FY_DEFAULT,
      draft: { ...EMPTY_DRAFT },
      applied: { ...EMPTY_DRAFT },
      quick: { ...EMPTY_QUICK },
      statusTab: "",
      openBoardOnly: false,
    };
  }
}

export function savePmProjectsFilters(input: {
  fy: PmFiscalYear;
  draft: PmProjectsFilterDraft;
  applied: PmProjectsFilterDraft;
  quick: DashQuickFilterValue;
  statusTab: "" | PmProjectStatus;
  openBoardOnly: boolean;
}) {
  try {
    const payload: PmProjectsFilterSnapshot = {
      fy: input.fy,
      draft: serializeDraft(input.draft),
      applied: serializeDraft(input.applied),
      quick: {
        owner: input.quick.owner ?? [],
        source: input.quick.source ?? [],
        urgency: input.quick.urgency ?? [],
      },
      statusTab: input.statusTab,
      openBoardOnly: input.openBoardOnly,
    };
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    // privacy mode
  }
}

export function clearPmProjectsFilters() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // privacy mode
  }
}

export { EMPTY_DRAFT as PM_PROJECTS_EMPTY_DRAFT, EMPTY_QUICK as PM_PROJECTS_EMPTY_QUICK, KEY as PM_PROJECTS_FILTERS_KEY };

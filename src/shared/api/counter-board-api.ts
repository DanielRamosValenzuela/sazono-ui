import { ApiError, apiRequest } from "@/shared/api/http-client";
import { floorApi } from "@/shared/api/floor-api";
import { buildCounterBoard } from "@/shared/lib/counter-board";
import type {
  CounterBoardParams,
  CounterBoardResponse,
} from "@/shared/types/floor";

const LEGACY_MODE_MS = 5 * 60_000;

let legacyUntil = 0;

async function getLegacyBoard(token: string, params: CounterBoardParams) {
  const items = await floorApi.listCounterSessions(
    token,
    params.branchId,
    params.mine,
  );
  return buildCounterBoard(items, params);
}

export async function getCounterBoard(
  token: string,
  params: CounterBoardParams,
): Promise<CounterBoardResponse> {
  if (Date.now() < legacyUntil) {
    return getLegacyBoard(token, params);
  }

  const query = new URLSearchParams({
    branchId: params.branchId,
    mine: String(params.mine),
    limit: String(params.limit),
    doneLimit: String(params.doneLimit),
  });
  const q = params.q.trim();

  if (q) {
    query.set("q", q);
  }

  if (params.section) {
    query.set("section", params.section);
  }

  try {
    return await apiRequest<CounterBoardResponse>(
      `/floor/counter-board?${query.toString()}`,
      { token },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      legacyUntil = Date.now() + LEGACY_MODE_MS;
      return getLegacyBoard(token, params);
    }

    throw error;
  }
}

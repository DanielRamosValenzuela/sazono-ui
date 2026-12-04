import { apiRequest } from "@/shared/api/http-client";
import type {
  AbandonTableSessionRequest,
  AssignTableSessionRequest,
  BranchStaffMember,
  CloseTableSessionRequest,
  CounterSession,
  CounterSessionListItem,
  CreateFloorTableRequest,
  CreateTableZoneRequest,
  FloorTable,
  MergeTableSessionsRequest,
  MergeTableSessionsResponse,
  MoveTableSessionRequest,
  MoveTableSessionResponse,
  OpenCounterSessionRequest,
  OpenTableSessionRequest,
  RenameCounterSessionRequest,
  RenameTableZoneRequest,
  SetTableZoneRequest,
  SetZoneStaffRequest,
  TableAssistanceRequest,
  TableAssistanceType,
  TableSessionDetail,
  TableZone,
  UpdateFloorTableRequest,
} from "@/shared/types/floor";

export const floorApi = {
  listTables(token: string, branchId: string) {
    return apiRequest<FloorTable[]>(
      `/floor/tables?branchId=${encodeURIComponent(branchId)}`,
      {
        token,
      }
    );
  },
  createTable(token: string, payload: CreateFloorTableRequest) {
    return apiRequest<FloorTable>("/floor/tables", {
      method: "POST",
      token,
      body: payload,
    });
  },
  updateTable(
    token: string,
    tableId: string,
    payload: UpdateFloorTableRequest
  ) {
    return apiRequest<FloorTable>(`/floor/tables/${tableId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  acknowledgeAssistance(
    token: string,
    tableId: string,
    type?: TableAssistanceType
  ) {
    return apiRequest<TableAssistanceRequest[]>(
      `/floor/tables/${tableId}/assistance/acknowledge`,
      {
        method: "POST",
        token,
        body: type ? { type } : {},
      }
    );
  },
  rotateTableQr(token: string, tableId: string) {
    return apiRequest<FloorTable>(`/floor/tables/${tableId}/rotate-qr`, {
      method: "POST",
      token,
    });
  },
  deleteTable(token: string, tableId: string) {
    return apiRequest<void>(`/floor/tables/${tableId}`, {
      method: "DELETE",
      token,
    });
  },
  openTableSession(token: string, payload: OpenTableSessionRequest) {
    return apiRequest<TableSessionDetail>("/floor/table-sessions/open", {
      method: "POST",
      token,
      body: payload,
    });
  },
  getCurrentSession(token: string, tableId: string) {
    return apiRequest<TableSessionDetail>(`/floor/tables/${tableId}/current-session`, {
      token,
    });
  },
  closeTableSession(
    token: string,
    tableSessionId: string,
    payload: CloseTableSessionRequest
  ) {
    return apiRequest<TableSessionDetail>(`/floor/table-sessions/${tableSessionId}/close`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  abandonTableSession(
    token: string,
    tableSessionId: string,
    payload: AbandonTableSessionRequest
  ) {
    return apiRequest<TableSessionDetail>(`/floor/table-sessions/${tableSessionId}/abandon`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  moveTableSession(
    token: string,
    tableSessionId: string,
    payload: MoveTableSessionRequest
  ) {
    return apiRequest<MoveTableSessionResponse>(`/floor/table-sessions/${tableSessionId}/move`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  mergeTableSessions(
    token: string,
    tableSessionId: string,
    payload: MergeTableSessionsRequest
  ) {
    return apiRequest<MergeTableSessionsResponse>(`/floor/table-sessions/${tableSessionId}/merge`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  assignTableSession(
    token: string,
    tableSessionId: string,
    payload: AssignTableSessionRequest
  ) {
    return apiRequest<TableSessionDetail>(`/floor/table-sessions/${tableSessionId}/assign`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  listZones(token: string, branchId: string) {
    return apiRequest<TableZone[]>(
      `/floor/zones?branchId=${encodeURIComponent(branchId)}`,
      {
        token,
      }
    );
  },
  createZone(token: string, payload: CreateTableZoneRequest) {
    return apiRequest<TableZone>("/floor/zones", {
      method: "POST",
      token,
      body: payload,
    });
  },
  renameZone(token: string, zoneId: string, payload: RenameTableZoneRequest) {
    return apiRequest<TableZone>(`/floor/zones/${zoneId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  deleteZone(token: string, zoneId: string) {
    return apiRequest<void>(`/floor/zones/${zoneId}`, {
      method: "DELETE",
      token,
    });
  },
  setTableZone(token: string, tableId: string, payload: SetTableZoneRequest) {
    return apiRequest<FloorTable>(`/floor/tables/${tableId}/zone`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  setZoneStaff(token: string, zoneId: string, payload: SetZoneStaffRequest) {
    return apiRequest<TableZone>(`/floor/zones/${zoneId}/staff`, {
      method: "PUT",
      token,
      body: payload,
    });
  },
  listBranchStaff(token: string, branchId: string) {
    return apiRequest<BranchStaffMember[]>(
      `/floor/branch-staff?branchId=${encodeURIComponent(branchId)}`,
      {
        token,
      }
    );
  },
  openCounterSession(token: string, payload: OpenCounterSessionRequest) {
    return apiRequest<CounterSession>("/floor/counter-sessions", {
      method: "POST",
      token,
      body: payload,
    });
  },
  listCounterSessions(token: string, branchId: string, mine: boolean) {
    return apiRequest<CounterSessionListItem[]>(
      `/floor/counter-sessions?branchId=${encodeURIComponent(branchId)}&mine=${mine}`,
      {
        token,
      }
    );
  },
  renameCounterSession(
    token: string,
    tableSessionId: string,
    payload: RenameCounterSessionRequest
  ) {
    return apiRequest<CounterSession>(`/floor/counter-sessions/${tableSessionId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
};

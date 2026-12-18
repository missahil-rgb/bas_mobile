// Breadcrumb: bas_mobile/src/components/admin/tally-agent/tallyAgentService.ts

import { tallyApiRequest } from '../tally-suite/tallySuiteUtils';
import {
  ITallyAgentContextResponse,
  ITallyAgentHistoryItem,
  ITallyAgentPacketMeta,
  ITallyAgentQueryResponse,
  ITallyAgentVoucherRow,
  TallyAgentConversationTurn,
  TallyAgentIntent,
} from './tallyAgentTypes';

export const tallyAgentService = {
  async getContext(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<ITallyAgentContextResponse> {
    return tallyApiRequest(apiUrl, token, '/finance/tally-agent/context', {
      query: { companyName },
      fallbackMsg: 'Failed to load Tally Agent context',
    });
  },

  async runQuery(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      query: string;
      companyName?: string;
      fromDate?: string;
      toDate?: string;
      conversationHistory?: TallyAgentConversationTurn[];
    }
  ): Promise<ITallyAgentQueryResponse> {
    return tallyApiRequest(apiUrl, token, '/finance/tally-agent/query', {
      method: 'POST',
      body,
      fallbackMsg: 'Tally Agent query failed',
    });
  },

  async loadMore(
    apiUrl: string,
    token: string | null | undefined,
    body: {
      query?: string;
      companyName?: string;
      intent: TallyAgentIntent;
      offset?: number;
      packetSize?: number;
      cursor?: Record<string, any>;
    }
  ): Promise<{
    rows: Record<string, any>[];
    vouchers?: ITallyAgentVoucherRow[];
    packet: ITallyAgentPacketMeta;
  }> {
    return tallyApiRequest(apiUrl, token, '/finance/tally-agent/load-more', {
      method: 'POST',
      body,
      fallbackMsg: 'Failed to load next packet',
    });
  },

  async getHistory(
    apiUrl: string,
    token: string | null | undefined,
    companyName?: string
  ): Promise<ITallyAgentHistoryItem[]> {
    const res = await tallyApiRequest<{ success: boolean; rows: ITallyAgentHistoryItem[] }>(
      apiUrl,
      token,
      '/finance/tally-agent/history',
      { query: { companyName, limit: 30 }, fallbackMsg: 'Failed to load history' }
    );
    return res.rows || [];
  },

  async deleteHistoryItem(
    apiUrl: string,
    token: string | null | undefined,
    id: string
  ): Promise<void> {
    await tallyApiRequest(apiUrl, token, `/finance/tally-agent/history/${id}`, {
      method: 'DELETE',
      fallbackMsg: 'Failed to delete history entry',
    });
  },
};

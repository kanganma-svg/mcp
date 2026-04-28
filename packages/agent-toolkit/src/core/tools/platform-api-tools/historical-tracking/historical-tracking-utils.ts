import { ToolInputType } from 'src/core/tool';
import { historicalTrackingToolSchema } from './historical-tracking-tool';
import { COLUMN_REQUIRED_FUNCTIONS, KNOWN_ERROR_CODES, GENERIC_ERROR_MESSAGE } from './historical-tracking.consts';

type HistoricalTrackingInput = ToolInputType<typeof historicalTrackingToolSchema>;

type SelectInput = {
  type: 'FUNCTION';
  as: string;
  function: {
    function: string;
    params?: Array<{
      type: 'COLUMN';
      as: string;
      column: { column_id: string };
    }>;
  };
};

type QueryInput = {
  from: { type: 'TABLE'; id: string };
  at_timestamps: string[];
  select: SelectInput[];
  group_by: Array<{ column_id: string; limit?: number }> | null;
  query: { operator: 'AND' | 'OR'; rules: Array<{ column_id: string; operator: string; compare_value: unknown }> } | null;
  limit: number;
};

export function buildSelectFromAggregations(aggregations: HistoricalTrackingInput['aggregations']): SelectInput[] {
  return aggregations.map((agg) => {
    if (COLUMN_REQUIRED_FUNCTIONS.has(agg.function) && !agg.columnId) {
      throw new Error(`Aggregation "${agg.alias}" uses function ${agg.function} which requires a columnId`);
    }

    if (!COLUMN_REQUIRED_FUNCTIONS.has(agg.function)) {
      return {
        type: 'FUNCTION' as const,
        as: agg.alias,
        function: { function: agg.function },
      };
    }

    return {
      type: 'FUNCTION' as const,
      as: agg.alias,
      function: {
        function: agg.function,
        params: [
          {
            type: 'COLUMN' as const,
            as: agg.columnId!,
            column: { column_id: agg.columnId! },
          },
        ],
      },
    };
  });
}

export function buildQueryFromFilters(filters?: HistoricalTrackingInput['filters']) {
  if (!filters || !filters.rules || filters.rules.length === 0) {
    return null;
  }

  return {
    operator: (filters.operator ?? 'AND') as 'AND' | 'OR',
    rules: filters.rules.map((rule) => ({
      column_id: rule.columnId,
      operator: rule.operator,
      compare_value: rule.compareValue,
    })),
  };
}

export function buildAggregateHistoryQueryInput(input: HistoricalTrackingInput): QueryInput {
  return {
    from: { type: 'TABLE', id: input.boardId.toString() },
    at_timestamps: input.timestamps,
    select: buildSelectFromAggregations(input.aggregations),
    group_by: input.groupBy?.map((g) => ({ column_id: g.columnId, limit: g.limit })) ?? null,
    query: buildQueryFromFilters(input.filters),
    limit: input.limit ?? 1000,
  };
}

type ResultEntry = {
  alias: string;
  value: { result?: number | null; value_string?: string; value_int?: number; value_float?: number; value_boolean?: boolean };
};

type DateResult = { entries: ResultEntry[] };

export function formatResultsForDisplay(results: DateResult[], timestamps: string[]): string {
  if (!results || results.length === 0) {
    return 'No historical data found for the specified parameters.';
  }

  const isTrend = timestamps.length > 1;
  const lines: string[] = [];

  if (isTrend) {
    lines.push(`Historical trend data across ${timestamps.length} dates:\n`);
  } else {
    lines.push(`Point-in-time snapshot for ${timestamps[0]}:\n`);
  }

  for (const row of results) {
    const parts: string[] = [];
    for (const entry of row.entries) {
      const val = entry.value;
      if ('result' in val && val.result !== undefined) {
        parts.push(`${entry.alias}: ${val.result ?? 'N/A'}`);
      } else {
        const displayVal =
          val.value_string ??
          val.value_int ??
          val.value_float ??
          (val.value_boolean !== undefined ? String(val.value_boolean) : 'N/A');
        parts.push(`${entry.alias}: ${displayVal}`);
      }
    }
    lines.push(parts.join(' | '));
  }

  return lines.join('\n');
}

export function classifyErrorMessage(errorMessage: string): string {
  for (const [code, userMessage] of Object.entries(KNOWN_ERROR_CODES)) {
    if (errorMessage.includes(code)) {
      return userMessage;
    }
  }
  return GENERIC_ERROR_MESSAGE;
}

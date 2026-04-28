import { z } from 'zod';
import { ToolInputType, ToolOutputType, ToolType } from '../../../tool';
import { BaseMondayApiTool, createMondayApiAnnotations } from '../base-monday-api-tool';
import { aggregateHistory } from './historical-tracking.graphql';
import {
  buildAggregateHistoryQueryInput,
  formatResultsForDisplay,
  classifyErrorMessage,
} from './historical-tracking-utils';
import {
  AGGREGATION_FUNCTIONS,
  FILTER_OPERATORS,
  MAX_LIMIT,
} from './historical-tracking.consts';

const aggregationSchema = z.object({
  alias: z.string().min(1).describe('A unique name for this aggregation in the result set (e.g., "item_count", "total_budget")'),
  function: z.enum(AGGREGATION_FUNCTIONS).describe('The aggregation function. Use COUNT_ITEMS for item counts, SUM/AVERAGE/MIN/MAX/MEDIAN for numeric columns.'),
  columnId: z.string().optional().describe('The column ID to aggregate. Required for all functions except COUNT_ITEMS.'),
});

const groupBySchema = z.object({
  columnId: z.string().describe('The column ID to group results by (e.g., "status", "person")'),
  limit: z.number().optional().describe('Maximum number of groups to return. Default: 1000.'),
});

const filterRuleSchema = z.object({
  columnId: z.string().describe('The column ID to filter by'),
  operator: z.enum(FILTER_OPERATORS).describe('The comparison operator'),
  compareValue: z.unknown().optional().describe('The value(s) to compare against'),
});

const filtersSchema = z.object({
  operator: z.enum(['AND', 'OR']).optional().describe('Logical operator to combine filter rules. Default: AND.'),
  rules: z.array(filterRuleSchema).min(1).describe('Array of filter rules to apply'),
});

export const historicalTrackingToolSchema = {
  boardId: z.number().int().positive().describe('The ID of the board to query historical data for'),
  timestamps: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Must be ISO date string'))
    .min(1)
    .max(15)
    .describe('ISO date strings. Multiple for trends, single for snapshot. Max 15.'),
  aggregations: z
    .array(aggregationSchema)
    .min(1)
    .describe('What to compute at each timestamp.'),
  groupBy: z
    .array(groupBySchema)
    .optional()
    .describe('Optional column(s) to group results by'),
  filters: filtersSchema
    .optional()
    .describe('Optional filters to narrow down which items are included'),
  limit: z.number().int().positive().max(MAX_LIMIT).optional().describe('Maximum number of result rows. Default: 1000.'),
};

export class HistoricalTrackingTool extends BaseMondayApiTool<typeof historicalTrackingToolSchema> {
  name = 'fetch_historical_tracking';
  type = ToolType.READ;
  annotations = createMondayApiAnnotations({
    title: 'Fetch Historical Board Data',
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
  });

  getDescription(): string {
    return (
      'Queries historical board data using the aggregate_history API. Two use cases: ' +
      '(1) Historical Trends — pass multiple timestamps to see how metrics evolved over time. ' +
      '(2) Point-in-Time Snapshots — pass a single timestamp to see the board state at that date. ' +
      'Supports COUNT_ITEMS, SUM, AVERAGE, MIN, MAX, MEDIAN, COUNT, COUNT_DISTINCT. ' +
      'Can group by columns (e.g., status, person) and apply filters. ' +
      'Requires Pro or Enterprise plan with historical tracking enabled on the board. ' +
      '[REQUIRED PRECONDITION]: Use get_board_info first to get column IDs and verify the board exists.'
    );
  }

  getInputSchema(): typeof historicalTrackingToolSchema {
    return historicalTrackingToolSchema;
  }

  protected async executeInternal(
    input: ToolInputType<typeof historicalTrackingToolSchema>,
  ): Promise<ToolOutputType<never>> {
    try {
      const queryInput = buildAggregateHistoryQueryInput(input);
      const res = await this.mondayApi.request(aggregateHistory, { query: queryInput });

      const results = (res as any).aggregate_history?.results ?? [];
      const displayText = formatResultsForDisplay(results, input.timestamps);

      return { content: displayText };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const userMessage = classifyErrorMessage(errorMessage);
      return { content: userMessage };
    }
  }
}

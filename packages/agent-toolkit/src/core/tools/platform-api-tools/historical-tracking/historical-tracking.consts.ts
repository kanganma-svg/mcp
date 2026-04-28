export const AGGREGATION_FUNCTIONS = [
  'AVERAGE',
  'COUNT',
  'COUNT_DISTINCT',
  'COUNT_ITEMS',
  'MAX',
  'MEDIAN',
  'MIN',
  'SUM',
] as const;

export const COLUMN_REQUIRED_FUNCTIONS = new Set<string>([
  'AVERAGE',
  'COUNT',
  'COUNT_DISTINCT',
  'MAX',
  'MEDIAN',
  'MIN',
  'SUM',
]);

export const FILTER_OPERATORS = [
  'ANY_OF',
  'NOT_ANY_OF',
  'GREATER_THAN',
  'GREATER_THAN_OR_EQUALS',
  'LOWER_THAN',
  'LOWER_THAN_OR_EQUAL',
  'IS_EMPTY',
  'IS_NOT_EMPTY',
] as const;

export const DEFAULT_LIMIT = 1000;
export const MAX_LIMIT = 10000;

export const KNOWN_ERROR_CODES: Record<string, string> = {
  OUT_OF_HISTORICAL_RANGE:
    'The requested dates are before the historical tracking start date for this board. Try querying more recent dates.',
  UNAUTHORISED: 'You are not authorized to access this board.',
  FEATURE_NOT_ENABLED: 'Historical tracking requires a Pro or Enterprise plan with the feature enabled.',
  NO_HISTORICAL_DATA:
    'No historical data is available for this board yet. The board may not have been set up for historical tracking.',
};

export const GENERIC_ERROR_MESSAGE =
  'Unable to fetch historical data. Please verify the board ID, column IDs, and date range, then try again.';

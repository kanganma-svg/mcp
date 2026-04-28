import { gql } from 'graphql-request';

export const aggregateHistory = gql`
  query AggregateHistory($query: AggregateHistoryQueryInput!) {
    aggregate_history(query: $query) {
      results {
        entries {
          alias
          value {
            ... on AggregateHistoryBasicAggregationResult {
              result
            }
            ... on AggregateHistoryGroupByResult {
              value_string
              value_int
              value_float
              value_boolean
            }
          }
        }
      }
    }
  }
`;

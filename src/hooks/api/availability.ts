import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { client } from '@/api/axios';
import {
  AvailabilityBlock,
  AvailabilityBlockCreate,
  AvailabilityBlockList,
  AvailabilityBlockUpdate,
  AvailabilityRule,
  AvailabilityRuleCreate,
  AvailabilityRuleList,
  AvailabilityRuleUpdate,
  FreeTimeResponse,
} from '@/api/entities';
import { getErrorMessage } from '@/api/error-message';
import {
  createDeleteMutationHook,
  createGetQueryHook,
  createPatchMutationHook,
  createPostMutationHook,
} from '@/api/helpers';

export const useListAvailabilityRules = createGetQueryHook<
  typeof AvailabilityRuleList,
  {},
  { resourceId?: string; limit?: number }
>({
  endpoint: '/v1/availability/rules',
  responseSchema: AvailabilityRuleList,
  rQueryParams: {
    queryKey: ['availability-rules'],
  },
});

export const useCreateAvailabilityRule = createPostMutationHook({
  endpoint: '/v1/availability/rules',
  bodySchema: AvailabilityRuleCreate,
  responseSchema: AvailabilityRule,
  rMutationParams: {
    onSuccess: (_d, _v, _c, qc) => {
      qc.invalidateQueries({ queryKey: ['availability-rules'] });
      qc.invalidateQueries({ queryKey: ['availability-free'] });
      notifications.show({ message: 'Правило создано' });
    },
    onError: (error) => notifications.show({ message: getErrorMessage(error), color: 'red' }),
  },
});

export const useUpdateAvailabilityRule = createPatchMutationHook({
  endpoint: '/v1/availability/rules/:ruleId',
  bodySchema: AvailabilityRuleUpdate,
  responseSchema: AvailabilityRule,
  rMutationParams: {
    onSuccess: (_d, _v, _c, qc) => {
      qc.invalidateQueries({ queryKey: ['availability-rules'] });
      qc.invalidateQueries({ queryKey: ['availability-free'] });
      notifications.show({ message: 'Правило обновлено' });
    },
    onError: (error) => notifications.show({ message: getErrorMessage(error), color: 'red' }),
  },
});

export const useDeleteAvailabilityRule = createDeleteMutationHook({
  endpoint: '/v1/availability/rules/:ruleId',
  rMutationParams: {
    onSuccess: (_d, _v, _c, qc) => {
      qc.invalidateQueries({ queryKey: ['availability-rules'] });
      qc.invalidateQueries({ queryKey: ['availability-free'] });
      notifications.show({ message: 'Правило удалено' });
    },
    onError: (error) => notifications.show({ message: getErrorMessage(error), color: 'red' }),
  },
});

export const useListAvailabilityBlocks = createGetQueryHook<
  typeof AvailabilityBlockList,
  {},
  { resourceId?: string; kind?: string; limit?: number }
>({
  endpoint: '/v1/availability/blocks',
  responseSchema: AvailabilityBlockList,
  rQueryParams: {
    queryKey: ['availability-blocks'],
  },
});

export const useCreateAvailabilityBlock = createPostMutationHook({
  endpoint: '/v1/availability/blocks',
  bodySchema: AvailabilityBlockCreate,
  responseSchema: AvailabilityBlock,
  rMutationParams: {
    onSuccess: (_d, _v, _c, qc) => {
      qc.invalidateQueries({ queryKey: ['availability-blocks'] });
      qc.invalidateQueries({ queryKey: ['availability-free'] });
      notifications.show({ message: 'Блокировка создана' });
    },
    onError: (error) => notifications.show({ message: getErrorMessage(error), color: 'red' }),
  },
});

export const useUpdateAvailabilityBlock = createPatchMutationHook({
  endpoint: '/v1/availability/blocks/:blockId',
  bodySchema: AvailabilityBlockUpdate,
  responseSchema: AvailabilityBlock,
  rMutationParams: {
    onSuccess: (_d, _v, _c, qc) => {
      qc.invalidateQueries({ queryKey: ['availability-blocks'] });
      qc.invalidateQueries({ queryKey: ['availability-free'] });
      notifications.show({ message: 'Блокировка обновлена' });
    },
    onError: (error) => notifications.show({ message: getErrorMessage(error), color: 'red' }),
  },
});

export const useDeleteAvailabilityBlock = createDeleteMutationHook({
  endpoint: '/v1/availability/blocks/:blockId',
  rMutationParams: {
    onSuccess: (_d, _v, _c, qc) => {
      qc.invalidateQueries({ queryKey: ['availability-blocks'] });
      qc.invalidateQueries({ queryKey: ['availability-free'] });
      notifications.show({ message: 'Блокировка удалена' });
    },
    onError: (error) => notifications.show({ message: getErrorMessage(error), color: 'red' }),
  },
});

export type FreeTimeQuery = {
  dateFrom: string;
  dateTo?: string;
  resourceId?: string;
  dimensionValueId?: string;
  weekdays?: number;
  slotMinutes?: number;
};

export function useQueryFreeTime(params: {
  query: FreeTimeQuery;
  enabled?: boolean;
}): UseQueryResult<FreeTimeResponse> {
  const { query, enabled = true } = params;

  return useQuery({
    queryKey: ['availability-free', query],
    enabled: Boolean(enabled && query.dateFrom),
    queryFn: async () => {
      const response = await client.get('/v1/availability/free', { params: query });
      return FreeTimeResponse.parse(response.data);
    },
  });
}

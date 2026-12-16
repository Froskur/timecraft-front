import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { modals } from '@mantine/modals';
import {
  AvailabilityBlock,
  AvailabilityBlockDayType,
  AvailabilityBlockKind,
  AvailabilityDayType,
  AvailabilityRule,
  Resource,
  ResourceKind,
} from '@/api/entities';
import { AddButton } from '@/components/add-button';
import { DataTable } from '@/components/data-table';
import { Page } from '@/components/page';
import { PageHeader } from '@/components/page-header';
import {
  useCreateAvailabilityBlock,
  useCreateAvailabilityRule,
  useDeleteAvailabilityBlock,
  useDeleteAvailabilityRule,
  useListAvailabilityBlocks,
  useListAvailabilityRules,
  useListResources,
  useQueryFreeTime,
  useUpdateAvailabilityBlock,
  useUpdateAvailabilityRule,
} from '@/hooks';
import { date } from '@/utilities/date';
import {
  dayKeysToMask,
  formatWeekdays,
  maskToDayKeys,
  WEEKDAY_BITS,
  WEEKDAYS_MON_FRI,
} from '@/utilities/weekdays';
import { QueryState } from '../query-state';

type Scheme = 'person' | 'equipment';

const SCHEME_COPY: Record<
  Scheme,
  { title: string; body: string; resourceHint: string; emptyFree: string }
> = {
  person: {
    title: 'Схема «человек главный» — как барбершоп',
    body: 'Расписание и свободное время считаются по мастерам. Кресла/кабинеты могут быть в справочнике и даже связаны с правилом, но сами по себе в расчёт свободного не входят как главный ресурс.',
    resourceHint: 'Выберите мастера (kind: человек). В демо: Anna Berg, Carl Holm.',
    emptyFree:
      'У выбранного мастера нет свободных интервалов в этом окне — проверьте правила и блокировки.',
  },
  equipment: {
    title: 'Схема «оборудование главное» — как автосервис',
    body: 'Расписание и свободное время считаются по подъёмникам/постам. Сотрудников может быть много — они вторичны; слоты «занятости» ведутся на оборудовании.',
    resourceHint:
      'Выберите оборудование. В демо есть «Hair dryer station»; для автосервиса добавьте подъёмники и правила на них.',
    emptyFree:
      'У выбранного оборудования нет свободных интервалов — добавьте правила работы на этот ресурс.',
  },
};

const DAY_TYPE_OPTIONS: { value: AvailabilityDayType; label: string }[] = [
  { value: 'all', label: 'Каждый день' },
  { value: 'weekdays', label: 'Дни недели' },
  { value: 'date', label: 'Одна дата' },
];

const BLOCK_DAY_TYPE_OPTIONS: { value: AvailabilityBlockDayType; label: string }[] = [
  { value: 'all', label: 'Каждый день' },
  { value: 'weekdays', label: 'Дни недели' },
  { value: 'date', label: 'Одна дата' },
  { value: 'absolute', label: 'Абсолютный интервал' },
];

const KIND_OPTIONS: { value: AvailabilityBlockKind; label: string }[] = [
  { value: 'break', label: 'Перерыв' },
  { value: 'block', label: 'Блокировка' },
];

function resourceLabel(item: Resource) {
  return item.displayName ? `${item.name} (${item.displayName})` : item.name;
}

function dayTypeLabel(dayType: string) {
  return (
    DAY_TYPE_OPTIONS.find((o) => o.value === dayType)?.label ||
    BLOCK_DAY_TYPE_OPTIONS.find((o) => o.value === dayType)?.label ||
    dayType
  );
}

type RuleFormValues = {
  dayType: AvailabilityDayType;
  weekdayKeys: string[];
  onDate: Date | null;
  timeFrom: string;
  timeTo: string;
  secondaryResourceId: string | null;
};

type BlockFormValues = {
  kind: AvailabilityBlockKind;
  dayType: AvailabilityBlockDayType;
  weekdayKeys: string[];
  onDate: Date | null;
  timeFrom: string;
  timeTo: string;
  startsAt: string;
  endsAt: string;
  title: string;
};

function RulesPanel({ resourceId, resources }: { resourceId: string; resources: Resource[] }) {
  const { data, isLoading, isError, error, refetch, isFetching } = useListAvailabilityRules({
    query: { resourceId, limit: 100 },
  });
  const { mutate: createItem, isPending: creating } = useCreateAvailabilityRule();
  const { mutate: updateItem, isPending: updating } = useUpdateAvailabilityRule();
  const { mutate: deleteItem } = useDeleteAvailabilityRule();

  const [opened, setOpened] = useState(false);
  const [editing, setEditing] = useState<AvailabilityRule | null>(null);

  const secondaryOptions = useMemo(
    () =>
      resources
        .filter((r) => r.id !== resourceId && (r.kind === 'room' || r.kind === 'equipment'))
        .map((r) => ({ value: r.id, label: resourceLabel(r) })),
    [resources, resourceId]
  );

  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of resources) map.set(r.id, resourceLabel(r));
    return map;
  }, [resources]);

  const form = useForm<RuleFormValues>({
    initialValues: {
      dayType: 'weekdays',
      weekdayKeys: maskToDayKeys(WEEKDAYS_MON_FRI),
      onDate: null,
      timeFrom: '09:00',
      timeTo: '18:00',
      secondaryResourceId: null,
    },
    validate: {
      timeFrom: (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : 'Формат ЧЧ:ММ'),
      timeTo: (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : 'Формат ЧЧ:ММ'),
      weekdayKeys: (v, values) =>
        values.dayType === 'weekdays' && v.length === 0 ? 'Выберите дни' : null,
      onDate: (v, values) => (values.dayType === 'date' && !v ? 'Укажите дату' : null),
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.setValues({
      dayType: 'weekdays',
      weekdayKeys: maskToDayKeys(WEEKDAYS_MON_FRI),
      onDate: null,
      timeFrom: '09:00',
      timeTo: '18:00',
      secondaryResourceId: null,
    });
    setOpened(true);
  };

  const openEdit = (item: AvailabilityRule) => {
    setEditing(item);
    form.setValues({
      dayType: item.dayType,
      weekdayKeys: maskToDayKeys(item.weekdays),
      onDate: item.onDate ? date(item.onDate).toDate() : null,
      timeFrom: item.timeFrom,
      timeTo: item.timeTo,
      secondaryResourceId: item.secondaryResourceId,
    });
    setOpened(true);
  };

  const close = () => {
    setOpened(false);
    setEditing(null);
    form.reset();
  };

  const handleSubmit = form.onSubmit((values) => {
    const payload = {
      resourceId,
      dayType: values.dayType,
      timeFrom: values.timeFrom,
      timeTo: values.timeTo,
      secondaryResourceId: values.secondaryResourceId || null,
      weekdays: values.dayType === 'weekdays' ? dayKeysToMask(values.weekdayKeys) : undefined,
      onDate:
        values.dayType === 'date' && values.onDate
          ? date(values.onDate).format('YYYY-MM-DD')
          : undefined,
    };

    if (editing) {
      updateItem(
        {
          variables: {
            ...payload,
            weekdays: values.dayType === 'weekdays' ? dayKeysToMask(values.weekdayKeys) : null,
            onDate:
              values.dayType === 'date' && values.onDate
                ? date(values.onDate).format('YYYY-MM-DD')
                : null,
          },
          route: { ruleId: editing.id },
        },
        { onSuccess: close }
      );
    } else {
      createItem({ variables: payload }, { onSuccess: close });
    }
  });

  const confirmDelete = (item: AvailabilityRule) => {
    modals.openConfirmModal({
      title: 'Удалить правило?',
      children: (
        <Text size="sm">
          Окно {item.timeFrom}–{item.timeTo} будет убрано из расчёта свободного времени.
        </Text>
      ),
      labels: { confirm: 'Удалить', cancel: 'Отмена' },
      confirmProps: { color: 'red' },
      onConfirm: () => deleteItem({ model: item, route: { ruleId: item.id } }),
    });
  };

  const items = data?.items ?? [];

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          Когда ресурс работает. Правила разворачиваются при запросе свободного времени.
        </Text>
        <Group>
          <Button variant="default" onClick={() => refetch()} loading={isFetching}>
            Обновить
          </Button>
          <AddButton onClick={openCreate}>Добавить правило</AddButton>
        </Group>
      </Group>

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={!isLoading && !isError && items.length === 0}
        emptyTitle="Правил пока нет"
        emptyDescription="Добавьте окно работы — например Пн–Пт 09:00–18:00."
      >
        <DataTable.Container>
          <DataTable.Table
            records={items}
            idAccessor="id"
            columns={[
              {
                accessor: 'dayType',
                title: 'Тип дня',
                render: (r) => dayTypeLabel(r.dayType),
              },
              {
                accessor: 'weekdays',
                title: 'Дни / дата',
                render: (r) =>
                  r.dayType === 'date' ? r.onDate || '—' : formatWeekdays(r.weekdays),
              },
              {
                accessor: 'timeFrom',
                title: 'Время',
                render: (r) => `${r.timeFrom}–${r.timeTo}`,
              },
              {
                accessor: 'secondaryResourceId',
                title: 'Связанный ресурс',
                render: (r) =>
                  r.secondaryResourceId
                    ? nameById.get(r.secondaryResourceId) || r.secondaryResourceId
                    : '—',
              },
              {
                accessor: 'actions',
                title: '',
                render: (r) => (
                  <DataTable.Actions onEdit={() => openEdit(r)} onDelete={() => confirmDelete(r)} />
                ),
              },
            ]}
          />
        </DataTable.Container>
      </QueryState>

      <Modal
        opened={opened}
        onClose={close}
        title={editing ? 'Правило доступности' : 'Новое правило'}
        centered
      >
        <form onSubmit={handleSubmit}>
          <Stack gap="sm">
            <Select label="Тип дня" data={DAY_TYPE_OPTIONS} {...form.getInputProps('dayType')} />
            {form.values.dayType === 'weekdays' && (
              <Checkbox.Group label="Дни недели" {...form.getInputProps('weekdayKeys')}>
                <Group mt="xs">
                  {WEEKDAY_BITS.map((d) => (
                    <Checkbox key={d.bit} value={String(d.bit)} label={d.label} />
                  ))}
                </Group>
              </Checkbox.Group>
            )}
            {form.values.dayType === 'date' && (
              <DatePickerInput
                label="Дата"
                valueFormat="YYYY-MM-DD"
                {...form.getInputProps('onDate')}
              />
            )}
            <Group grow>
              <TextInput label="С" placeholder="09:00" {...form.getInputProps('timeFrom')} />
              <TextInput label="До" placeholder="18:00" {...form.getInputProps('timeTo')} />
            </Group>
            <Select
              label="Связанный ресурс (необязательно)"
              description="Например кресло: его перерывы вычитаются из свободного у этого правила"
              clearable
              data={secondaryOptions}
              {...form.getInputProps('secondaryResourceId')}
            />
            <Group justify="flex-end" mt="sm">
              <Button variant="default" onClick={close}>
                Отмена
              </Button>
              <Button type="submit" loading={creating || updating}>
                Сохранить
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}

function BlocksPanel({ resourceId }: { resourceId: string }) {
  const { data, isLoading, isError, error, refetch, isFetching } = useListAvailabilityBlocks({
    query: { resourceId, limit: 100 },
  });
  const { mutate: createItem, isPending: creating } = useCreateAvailabilityBlock();
  const { mutate: updateItem, isPending: updating } = useUpdateAvailabilityBlock();
  const { mutate: deleteItem } = useDeleteAvailabilityBlock();

  const [opened, setOpened] = useState(false);
  const [editing, setEditing] = useState<AvailabilityBlock | null>(null);

  const form = useForm<BlockFormValues>({
    initialValues: {
      kind: 'break',
      dayType: 'weekdays',
      weekdayKeys: maskToDayKeys(WEEKDAYS_MON_FRI),
      onDate: null,
      timeFrom: '12:00',
      timeTo: '12:30',
      startsAt: '',
      endsAt: '',
      title: '',
    },
    validate: {
      weekdayKeys: (v, values) =>
        values.dayType === 'weekdays' && v.length === 0 ? 'Выберите дни' : null,
      onDate: (v, values) => (values.dayType === 'date' && !v ? 'Укажите дату' : null),
      timeFrom: (v, values) =>
        values.dayType !== 'absolute' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)
          ? 'Формат ЧЧ:ММ'
          : null,
      timeTo: (v, values) =>
        values.dayType !== 'absolute' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)
          ? 'Формат ЧЧ:ММ'
          : null,
      startsAt: (v, values) =>
        values.dayType === 'absolute' && !v.trim() ? 'Укажите начало' : null,
      endsAt: (v, values) => (values.dayType === 'absolute' && !v.trim() ? 'Укажите конец' : null),
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.setValues({
      kind: 'break',
      dayType: 'weekdays',
      weekdayKeys: maskToDayKeys(WEEKDAYS_MON_FRI),
      onDate: null,
      timeFrom: '12:00',
      timeTo: '12:30',
      startsAt: '',
      endsAt: '',
      title: '',
    });
    setOpened(true);
  };

  const openEdit = (item: AvailabilityBlock) => {
    setEditing(item);
    form.setValues({
      kind: item.kind,
      dayType: item.dayType,
      weekdayKeys: maskToDayKeys(item.weekdays),
      onDate: item.onDate ? date(item.onDate).toDate() : null,
      timeFrom: item.timeFrom || '12:00',
      timeTo: item.timeTo || '12:30',
      startsAt: item.startsAt || '',
      endsAt: item.endsAt || '',
      title: item.title || '',
    });
    setOpened(true);
  };

  const close = () => {
    setOpened(false);
    setEditing(null);
    form.reset();
  };

  const handleSubmit = form.onSubmit((values) => {
    const base = {
      resourceId,
      kind: values.kind,
      dayType: values.dayType,
      title: values.title.trim() || undefined,
    };

    const variables =
      values.dayType === 'absolute'
        ? {
            ...base,
            startsAt: values.startsAt.trim(),
            endsAt: values.endsAt.trim(),
          }
        : {
            ...base,
            timeFrom: values.timeFrom,
            timeTo: values.timeTo,
            weekdays: values.dayType === 'weekdays' ? dayKeysToMask(values.weekdayKeys) : undefined,
            onDate:
              values.dayType === 'date' && values.onDate
                ? date(values.onDate).format('YYYY-MM-DD')
                : undefined,
          };

    if (editing) {
      updateItem(
        {
          variables: {
            ...variables,
            weekdays: values.dayType === 'weekdays' ? dayKeysToMask(values.weekdayKeys) : null,
            onDate:
              values.dayType === 'date' && values.onDate
                ? date(values.onDate).format('YYYY-MM-DD')
                : null,
            startsAt: values.dayType === 'absolute' ? values.startsAt.trim() : null,
            endsAt: values.dayType === 'absolute' ? values.endsAt.trim() : null,
            timeFrom: values.dayType === 'absolute' ? null : values.timeFrom,
            timeTo: values.dayType === 'absolute' ? null : values.timeTo,
            title: values.title.trim() || null,
          },
          route: { blockId: editing.id },
        },
        { onSuccess: close }
      );
    } else {
      createItem({ variables }, { onSuccess: close });
    }
  });

  const confirmDelete = (item: AvailabilityBlock) => {
    modals.openConfirmModal({
      title: 'Удалить блокировку?',
      children: (
        <Text size="sm">
          «{item.title || KIND_OPTIONS.find((k) => k.value === item.kind)?.label}» перестанет
          вырезать свободное время.
        </Text>
      ),
      labels: { confirm: 'Удалить', cancel: 'Отмена' },
      confirmProps: { color: 'red' },
      onConfirm: () => deleteItem({ model: item, route: { blockId: item.id } }),
    });
  };

  const items = data?.items ?? [];

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          Перерывы и блокировки вычитаются из окон правил.
        </Text>
        <Group>
          <Button variant="default" onClick={() => refetch()} loading={isFetching}>
            Обновить
          </Button>
          <AddButton onClick={openCreate}>Добавить</AddButton>
        </Group>
      </Group>

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={!isLoading && !isError && items.length === 0}
        emptyTitle="Перерывов и блокировок нет"
        emptyDescription="Например обед 12:00–12:30 или разовая блокировка на обучение."
      >
        <DataTable.Container>
          <DataTable.Table
            records={items}
            idAccessor="id"
            columns={[
              {
                accessor: 'kind',
                title: 'Тип',
                render: (r) => KIND_OPTIONS.find((k) => k.value === r.kind)?.label || r.kind,
              },
              {
                accessor: 'title',
                title: 'Название',
                render: (r) => r.title || '—',
              },
              {
                accessor: 'dayType',
                title: 'Когда',
                render: (r) => {
                  if (r.dayType === 'absolute') {
                    return `${r.startsAt || '—'} → ${r.endsAt || '—'}`;
                  }
                  const days = r.dayType === 'date' ? r.onDate || '—' : formatWeekdays(r.weekdays);
                  return `${dayTypeLabel(r.dayType)}: ${days} ${r.timeFrom || ''}–${r.timeTo || ''}`;
                },
              },
              {
                accessor: 'actions',
                title: '',
                render: (r) => (
                  <DataTable.Actions onEdit={() => openEdit(r)} onDelete={() => confirmDelete(r)} />
                ),
              },
            ]}
          />
        </DataTable.Container>
      </QueryState>

      <Modal
        opened={opened}
        onClose={close}
        title={editing ? 'Перерыв / блокировка' : 'Новый перерыв или блокировка'}
        centered
      >
        <form onSubmit={handleSubmit}>
          <Stack gap="sm">
            <Select label="Тип" data={KIND_OPTIONS} {...form.getInputProps('kind')} />
            <TextInput label="Название" placeholder="Обед" {...form.getInputProps('title')} />
            <Select
              label="Тип дня"
              data={BLOCK_DAY_TYPE_OPTIONS}
              {...form.getInputProps('dayType')}
            />
            {form.values.dayType === 'weekdays' && (
              <Checkbox.Group label="Дни недели" {...form.getInputProps('weekdayKeys')}>
                <Group mt="xs">
                  {WEEKDAY_BITS.map((d) => (
                    <Checkbox key={d.bit} value={String(d.bit)} label={d.label} />
                  ))}
                </Group>
              </Checkbox.Group>
            )}
            {form.values.dayType === 'date' && (
              <DatePickerInput
                label="Дата"
                valueFormat="YYYY-MM-DD"
                {...form.getInputProps('onDate')}
              />
            )}
            {form.values.dayType === 'absolute' ? (
              <Group grow>
                <TextInput
                  label="Начало (ISO)"
                  placeholder="2026-03-17T10:00:00.000Z"
                  {...form.getInputProps('startsAt')}
                />
                <TextInput
                  label="Конец (ISO)"
                  placeholder="2026-03-17T11:00:00.000Z"
                  {...form.getInputProps('endsAt')}
                />
              </Group>
            ) : (
              <Group grow>
                <TextInput label="С" placeholder="12:00" {...form.getInputProps('timeFrom')} />
                <TextInput label="До" placeholder="12:30" {...form.getInputProps('timeTo')} />
              </Group>
            )}
            <Group justify="flex-end" mt="sm">
              <Button variant="default" onClick={close}>
                Отмена
              </Button>
              <Button type="submit" loading={creating || updating}>
                Сохранить
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}

function FreeTimePanel({
  resourceId,
  emptyDescription,
}: {
  resourceId: string;
  emptyDescription: string;
}) {
  const [dateFrom, setDateFrom] = useState<Date | null>(date('2026-03-16').toDate());
  const [dateTo, setDateTo] = useState<Date | null>(date('2026-03-17').toDate());
  const [slotMinutes, setSlotMinutes] = useState<number | string>(30);

  const query = {
    dateFrom: dateFrom ? date(dateFrom).format('YYYY-MM-DD') : '',
    dateTo: dateTo ? date(dateTo).format('YYYY-MM-DD') : undefined,
    resourceId,
    slotMinutes: typeof slotMinutes === 'number' && slotMinutes > 0 ? slotMinutes : undefined,
  };

  const { data, isLoading, isError, error, refetch, isFetching, isFetched } = useQueryFreeTime({
    query,
    enabled: Boolean(query.dateFrom && resourceId),
  });

  const intervals = data?.items?.[0]?.intervals ?? [];
  const resourceName = data?.items?.[0]?.resourceName;

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Свободные интервалы по правилам минус перерывы/блоки. Записи (booking) в этом срезе ещё не
        вычитаются.
      </Text>
      <Group align="flex-end" wrap="wrap">
        <DatePickerInput
          label="С даты"
          value={dateFrom}
          onChange={setDateFrom}
          valueFormat="YYYY-MM-DD"
        />
        <DatePickerInput
          label="По дату"
          value={dateTo}
          onChange={setDateTo}
          valueFormat="YYYY-MM-DD"
        />
        <NumberInput
          label="Слот, мин"
          description="Пусто — только интервалы"
          value={slotMinutes}
          onChange={setSlotMinutes}
          min={0}
          max={1440}
          w={140}
          allowDecimal={false}
        />
        <Button onClick={() => refetch()} loading={isFetching}>
          Показать
        </Button>
      </Group>

      {data && (
        <Text size="sm" c="dimmed">
          Часовой пояс аккаунта: {data.timezone}
          {resourceName ? ` · ${resourceName}` : ''}
          {data.slotMinutes ? ` · слоты по ${data.slotMinutes} мин` : ''}
        </Text>
      )}

      <QueryState
        isLoading={isLoading && !isFetched}
        isError={isError}
        error={error}
        isEmpty={isFetched && !isError && intervals.length === 0}
        emptyTitle="Свободного времени нет"
        emptyDescription={emptyDescription}
      >
        <DataTable.Container>
          <DataTable.Table
            records={intervals.map((item, index) => ({ ...item, id: `${item.date}-${index}` }))}
            idAccessor="id"
            columns={[
              { accessor: 'date', title: 'Дата' },
              {
                accessor: 'timeFrom',
                title: 'Интервал',
                render: (r) => `${r.timeFrom}–${r.timeTo}`,
              },
              {
                accessor: 'slots',
                title: 'Старт слотов',
                render: (r) => (r.slots?.length ? r.slots.join(', ') : '—'),
              },
            ]}
          />
        </DataTable.Container>
      </QueryState>
    </Stack>
  );
}

export default function AvailabilityPage() {
  const [scheme, setScheme] = useState<Scheme>('person');
  const [resourceId, setResourceId] = useState<string | null>(null);
  const { data: resourcesData, isLoading: resourcesLoading } = useListResources();

  const resources = resourcesData?.items ?? [];
  const primaryKind: ResourceKind = scheme === 'person' ? 'person' : 'equipment';
  const primaryResources = useMemo(
    () => resources.filter((r) => r.kind === primaryKind),
    [resources, primaryKind]
  );
  const copy = SCHEME_COPY[scheme];
  const firstPrimaryId = primaryResources[0]?.id ?? null;

  useEffect(() => {
    if (!resourceId || !primaryResources.some((r) => r.id === resourceId)) {
      setResourceId(firstPrimaryId);
    }
  }, [scheme, firstPrimaryId, primaryResources, resourceId]);

  return (
    <Page title="Доступность">
      <PageHeader title="Доступность" />

      <Stack gap="md" mb="lg" maw={720}>
        <Text c="dimmed">
          Правила работы, перерывы и просмотр свободных интервалов для ресурса. Две базовые схемы
          расписания — один продукт, разный главный ресурс.
        </Text>
        <SegmentedControl
          value={scheme}
          onChange={(v) => setScheme(v as Scheme)}
          data={[
            { value: 'person', label: 'Люди (барбершоп)' },
            { value: 'equipment', label: 'Оборудование (автосервис)' },
          ]}
        />
        <Alert title={copy.title} color="blue" variant="light">
          {copy.body}
        </Alert>
        <Select
          label="Ресурс для расписания"
          description={copy.resourceHint}
          placeholder={resourcesLoading ? 'Загрузка…' : 'Выберите ресурс'}
          data={primaryResources.map((r) => ({ value: r.id, label: resourceLabel(r) }))}
          value={resourceId}
          onChange={setResourceId}
          searchable
          nothingFoundMessage="Нет ресурсов этого типа"
        />
      </Stack>

      {!resourceId ? (
        <QueryState
          isLoading={resourcesLoading}
          isError={false}
          error={null}
          isEmpty={!resourcesLoading}
          emptyTitle="Нет подходящего ресурса"
          emptyDescription={
            scheme === 'person'
              ? 'Создайте ресурс kind «человек» на экране Ресурсы — или войдите в демо (Anna / Carl).'
              : 'Создайте ресурс kind «оборудование» (подъёмник) и повесьте на него правила.'
          }
        >
          {null}
        </QueryState>
      ) : (
        <Tabs defaultValue="rules">
          <Tabs.List>
            <Tabs.Tab value="rules">Правила</Tabs.Tab>
            <Tabs.Tab value="blocks">Перерывы и блоки</Tabs.Tab>
            <Tabs.Tab value="free">Свободное время</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="rules" pt="md">
            <RulesPanel resourceId={resourceId} resources={resources} />
          </Tabs.Panel>
          <Tabs.Panel value="blocks" pt="md">
            <BlocksPanel resourceId={resourceId} />
          </Tabs.Panel>
          <Tabs.Panel value="free" pt="md">
            <FreeTimePanel resourceId={resourceId} emptyDescription={copy.emptyFree} />
          </Tabs.Panel>
        </Tabs>
      )}
    </Page>
  );
}

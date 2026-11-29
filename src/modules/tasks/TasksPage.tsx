import { useRef, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import { CheckSquare, Columns3, List, Plus, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState } from '@/components/ui/empty-state';
import { Kbd } from '@/components/ui/kbd';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LoadingBlock } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useT, type TKey } from '@/lib/i18n';
import { errorMessage } from '@/lib/ipc/commands';
import type { DueFilter, TaskFilter } from '@/lib/ipc/contract';
import { useUiStore } from '@/app/ui-store';
import {
  buildTasksSearch,
  countExtraFilters,
  doneLast,
  DUES,
  parseTasksQuery,
  PRIORITIES,
  SORTS,
  STATUSES,
  type TasksQuery,
  type TasksView,
} from './filters';
import { useProjects } from '@/modules/projects/hooks';
import { useAreas, useDateCtx, useTags, useTasks } from './hooks';
import { TaskBoard } from './TaskBoard';
import { TaskDetailPanel } from './TaskDetailPanel';
import { TaskList } from './TaskList';
import { cn } from '@/lib/utils';

const ALL = '__all';

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string | undefined) => void;
  options: { value: string; label: string }[];
}) {
  const t = useT();
  const id = `f-${label}`;
  return (
    <div className="flex items-center justify-between gap-2">
      <Label htmlFor={id} className="text-muted">
        {label}
      </Label>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? undefined : v)}>
        <SelectTrigger id={id} className="h-8 w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('tasks.filter.all')}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type WorkspaceProps = {
  /** Có `projectId`: chỉ hiện Task của dự án đó, ẩn bộ lọc Area, Task mới thuộc dự án. */
  projectId?: string;
  /** Cố định List hoặc Board (không hiện nút đổi chế độ xem). */
  forcedView?: TasksView;
  openId: string | undefined;
  onOpen: (id: string) => void;
  onClose: () => void;
  heading?: ReactNode;
};

/** Trang Tasks và hai tab Tasks/Board của Project dùng chung phần này. */
export function TasksWorkspace({
  projectId,
  forcedView,
  openId: id,
  onOpen: open,
  onClose: close,
  heading,
}: WorkspaceProps) {
  const t = useT();
  const ctx = useDateCtx();
  const [sp, setSp] = useSearchParams();
  const setCreateOpen = useUiStore((s) => s.setCreateTaskOpen);
  const query = parseTasksQuery(sp);
  const view = forcedView ?? query.view;
  const filter: TaskFilter = projectId ? { ...query.filter, projectId } : query.filter;
  const { data: projects = [] } = useProjects(false);
  const projectsById = new Map(projects.map((p) => [p.id, p]));
  const { data, isLoading, error, refetch } = useTasks(filter);
  const { data: tags = [] } = useTags();
  const { data: areas = [] } = useAreas();
  const bodyRef = useRef<HTMLDivElement>(null);

  const update = (next: Partial<TasksQuery> & { filter?: TaskFilter }) => {
    const params = new URLSearchParams(
      buildTasksSearch({ view, filter, ...next }).replace(/^\?/, ''),
    );
    params.delete('project');
    const taskParam = sp.get('task');
    if (taskParam) params.set('task', taskParam);
    setSp(params, { replace: true });
  };
  const patchFilter = (p: Partial<TaskFilter>) => {
    const next: TaskFilter = { ...filter, ...p };
    delete next.projectId;
    (Object.keys(next) as (keyof TaskFilter)[]).forEach((k) => {
      if (next[k] === undefined) delete next[k];
    });
    update({ filter: next });
  };

  /** Đóng panel rồi trả tiêu điểm về dòng/thẻ của Task đó (UX-10). */
  const closePanel = () => {
    const closing = id;
    close();
    if (!closing) return;
    window.requestAnimationFrame(() => {
      const root = bodyRef.current;
      if (!root) return;
      const card = root.querySelector<HTMLElement>(`[data-task-card="${CSS.escape(closing)}"]`);
      const list = root.querySelector<HTMLElement>('[role="listbox"]');
      (card ?? list)?.focus();
    });
  };

  const hasFilter = Object.keys(filter).filter((k) => k !== 'projectId').length > 0;
  const extraCount = countExtraFilters(filter, !projectId);
  const manualSort = !filter.sort || filter.sort === 'Manual';
  const quick: { value: DueFilter | undefined; label: string }[] = [
    { value: undefined, label: t('tasks.quick.all') },
    ...DUES.map((d) => ({ value: d, label: t(`tasks.quick.${d}` as TKey) })),
  ];
  const views: { value: TasksView; label: string; icon: typeof List }[] = [
    { value: 'list', label: t('tasks.viewList'), icon: List },
    { value: 'board', label: t('tasks.viewBoard'), icon: Columns3 },
  ];

  let body;
  if (isLoading) body = <LoadingBlock label={t('common.loading')} rows={6} />;
  else if (error)
    body = (
      <ErrorState
        title={t('common.loadError')}
        message={errorMessage(error)}
        retryLabel={t('common.retry')}
        onRetry={() => void refetch()}
      />
    );
  else if (!data || data.length === 0)
    body = (
      <EmptyState
        icon={<CheckSquare />}
        title={hasFilter ? t('tasks.emptyFiltered') : t('tasks.empty')}
        hint={
          hasFilter ? undefined : (
            <>
              {t('tasks.emptyHint', { shortcut: '\u0000' }).split('\u0000')[0]}
              <Kbd>Ctrl+N</Kbd>
              {t('tasks.emptyHint', { shortcut: '\u0000' }).split('\u0000')[1]}
            </>
          )
        }
      />
    );
  else if (view === 'board') body = <TaskBoard tasks={data} ctx={ctx} openId={id} onOpen={open} />;
  else
    body = (
      <TaskList
        tasks={manualSort ? doneLast(data) : data}
        tags={tags}
        ctx={ctx}
        openId={id}
        onOpen={open}
        projectsById={projectsById}
        hideProject={!!projectId}
      />
    );

  return (
    <div className="relative flex h-full min-w-0">
      <div className={cn('flex min-w-[32rem] flex-1 flex-col gap-3', !projectId && 'p-6')}>
        <div className="flex items-center justify-between gap-3">
          {heading ?? (
            <div className="flex min-w-0 items-baseline gap-2">
              <h1 className="text-xl font-semibold">{t('tasks.title')}</h1>
              {data && (
                <span className="text-sm text-muted tabular-nums" data-testid="tasks-count">
                  {t('tasks.count', { n: data.length })}
                </span>
              )}
            </div>
          )}
          <div className="flex items-center gap-2">
            {!forcedView && (
              <div
                role="group"
                aria-label={t('tasks.views')}
                className="flex rounded-md border border-border"
              >
                {views.map((v) => (
                  <button
                    key={v.value}
                    type="button"
                    aria-pressed={view === v.value}
                    onClick={() => update({ view: v.value })}
                    className={cn(
                      'flex h-8 items-center gap-1.5 px-3 text-sm first:rounded-l-md last:rounded-r-md',
                      view === v.value ? 'bg-primary text-primary-fg' : 'hover:bg-border/60',
                    )}
                  >
                    <v.icon className="size-4" aria-hidden />
                    {v.label}
                  </button>
                ))}
              </div>
            )}
            <Button size="sm" onClick={() => setCreateOpen(true, projectId)}>
              <Plus />
              {t('tasks.new')}
            </Button>
          </div>
        </div>

        <div className="flex items-start justify-between gap-3">
          <div role="group" aria-label={t('tasks.quick')} className="flex flex-wrap gap-1.5">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                aria-pressed={filter.due === q.value}
                onClick={() => patchFilter({ due: q.value })}
                className={cn(
                  'h-7 rounded-full border px-3 text-xs',
                  filter.due === q.value
                    ? 'border-primary bg-primary text-primary-fg'
                    : 'border-border hover:bg-border/60',
                )}
              >
                {q.label}
              </button>
            ))}
          </div>
          <Popover.Root>
            <Popover.Trigger asChild>
              <Button variant="secondary" size="sm" className="shrink-0">
                <SlidersHorizontal />
                {extraCount > 0
                  ? t('tasks.filter.moreN', { n: extraCount })
                  : t('tasks.filter.more')}
              </Button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={6}
                aria-label={t('tasks.filter.more')}
                className="z-50 w-72 space-y-3 rounded-md border border-border bg-surface p-3 text-text shadow-md"
              >
                <FilterSelect
                  label={t('tasks.filter.status')}
                  value={filter.status?.[0] ?? ''}
                  onChange={(v) =>
                    patchFilter({ status: v ? STATUSES.filter((s) => s === v) : undefined })
                  }
                  options={STATUSES.map((s) => ({ value: s, label: t(`status.${s}` as TKey) }))}
                />
                <FilterSelect
                  label={t('tasks.filter.priority')}
                  value={filter.priority?.[0] ?? ''}
                  onChange={(v) =>
                    patchFilter({ priority: v ? PRIORITIES.filter((p) => p === v) : undefined })
                  }
                  options={PRIORITIES.map((p) => ({
                    value: p,
                    label: t(`priority.${p}` as TKey),
                  }))}
                />
                <FilterSelect
                  label={t('tasks.filter.tag')}
                  value={filter.tagId ?? ''}
                  onChange={(v) => patchFilter({ tagId: v })}
                  options={tags.map((x) => ({ value: x.id, label: x.name }))}
                />
                {!projectId && (
                  <FilterSelect
                    label={t('tasks.filter.area')}
                    value={filter.areaId ?? ''}
                    onChange={(v) => patchFilter({ areaId: v })}
                    options={areas.map((a) => ({ value: a.id, label: a.name }))}
                  />
                )}
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="f-sort" className="text-muted">
                    {t('tasks.filter.sort')}
                  </Label>
                  <Select
                    value={filter.sort ?? 'Manual'}
                    onValueChange={(v) =>
                      patchFilter({ sort: v === 'Manual' ? undefined : (v as TaskFilter['sort']) })
                    }
                  >
                    <SelectTrigger id="f-sort" className="h-8 w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SORTS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t(`tasks.sort.${s}` as TKey)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="f-archived"
                    checked={!!filter.archived}
                    onCheckedChange={(v) => patchFilter({ archived: v ? true : undefined })}
                  />
                  <Label htmlFor="f-archived">{t('tasks.showArchived')}</Label>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={extraCount === 0}
                  onClick={() =>
                    patchFilter({
                      status: undefined,
                      priority: undefined,
                      tagId: undefined,
                      areaId: undefined,
                      sort: undefined,
                      archived: undefined,
                    })
                  }
                >
                  {t('tasks.filter.clear')}
                </Button>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>

        <div
          ref={bodyRef}
          className="flex min-h-0 flex-1 flex-col"
          onKeyDown={(e) => {
            // UX-10: Esc ở danh sách/Bảng đóng panel; Esc của dialog/popover đã được xử lý (defaultPrevented).
            if (e.key === 'Escape' && !e.defaultPrevented && id) {
              e.preventDefault();
              closePanel();
            }
          }}
        >
          {body}
        </div>
      </div>
      {id && <TaskDetailPanel key={id} id={id} onClose={closePanel} />}
    </div>
  );
}

export function TasksPage() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { id } = useParams();
  return (
    <TasksWorkspace
      openId={id}
      onOpen={(taskId) => void navigate(`/tasks/${taskId}${search}`)}
      onClose={() => void navigate(`/tasks${search}`)}
    />
  );
}

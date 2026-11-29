import { useNavigate } from 'react-router-dom';
import { useUiStore } from '@/app/ui-store';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateTime } from '@/lib/format/date';
import { useT } from '@/lib/i18n';
import type { MissedReminder } from '@/lib/ipc/contract';
import { utcToLocalParts } from '@/lib/tz';
import { useDateCtx } from '@/modules/tasks/hooks';
import { useDismissReminder, useMissedReminders } from './hooks';
import { routeFor } from './offsets';

/** Danh sách nhắc nhở bị lỡ: chỉ mở khi người dùng bấm "Xem" ở banner trên Today. */
export function MissedRemindersDialog() {
  const t = useT();
  const ctx = useDateCtx();
  const navigate = useNavigate();
  const { data = [] } = useMissedReminders();
  const isOpen = useUiStore((s) => s.missedOpen);
  const setOpen = useUiStore((s) => s.setMissedOpen);
  const dismiss = useDismissReminder();
  const open = isOpen && data.length > 0;

  const openItem = (m: MissedReminder) => {
    setOpen(false);
    const { taskId, eventId } = m.reminder;
    void navigate(
      routeFor(
        { ...(taskId ? { taskId } : {}), ...(eventId ? { eventId } : {}) },
        utcToLocalParts(m.dueLabelAt, ctx.timezone).date,
      ),
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{t('missed.title', { n: data.length })}</DialogTitle>
        <DialogDescription>{t('missed.desc')}</DialogDescription>
        <ul className="mt-3 max-h-72 space-y-1 overflow-auto">
          {data.map((m) => (
            <li
              key={m.reminder.id}
              className="flex items-center gap-2 rounded-md border border-border px-3 py-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{m.title || t('missed.deleted')}</span>
                <span className="block text-xs text-muted tabular-nums">
                  {formatDateTime(m.dueLabelAt, ctx.dateFormat, ctx.timezone)}
                </span>
              </span>
              <Button
                variant="secondary"
                size="sm"
                aria-label={t('missed.openAria', { title: m.title })}
                onClick={() => openItem(m)}
              >
                {t('missed.open')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={t('missed.dismissAria', { title: m.title })}
                disabled={dismiss.isPending}
                onClick={() => dismiss.mutate(m.reminder.id)}
              >
                {t('missed.dismiss')}
              </Button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t('common.close')}
          </Button>
          <Button
            variant="secondary"
            disabled={dismiss.isPending}
            onClick={() => dismiss.mutate('all')}
          >
            {t('missed.dismissAll')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

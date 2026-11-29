import { useEffect, useRef, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/input';
import { useT } from '@/lib/i18n';
import { utcToLocalParts } from '@/lib/tz';
import { cn } from '@/lib/utils';
import { useDateCtx } from '@/modules/tasks/hooks';

/** Debounce tự lưu: cùng 800 ms với `DraftField` của Tasks. */
export const DESCRIPTION_SAVE_DELAY_MS = 800;

type Status = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

/**
 * Mô tả Project (UX-22): ô nhập không có tay kéo, tự lưu khi blur hoặc sau 800 ms không gõ,
 * kèm trạng thái lưu ("Chưa lưu…", "Đang lưu…", "Đã lưu lúc HH:mm", "Lỗi lưu, thử lại").
 */
export function ProjectDescriptionField({
  id,
  label,
  value,
  onSave,
}: {
  id: string;
  label: string;
  value: string;
  /** Lưu; resolve khi xong, reject khi lỗi. */
  onSave: (description: string) => Promise<unknown>;
}) {
  const t = useT();
  const { timezone } = useDateCtx();
  const [draft, setDraft] = useState(value);
  const [prev, setPrev] = useState(value);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [savedText, setSavedText] = useState<string | null>(null);
  if (value !== prev) {
    setPrev(value);
    if (draft === prev) setDraft(value);
  }

  const latest = useRef({ draft, value, onSave });
  useEffect(() => {
    latest.current = { draft, value, onSave };
  });

  const commit = () => {
    const { draft: d, value: v, onSave: save } = latest.current;
    if (d === v) return;
    setSaving(true);
    setFailed(false);
    save(d)
      .then(() => {
        setSavedAt(new Date());
        setSavedText(d);
      })
      .catch(() => setFailed(true))
      .finally(() => setSaving(false));
  };

  useEffect(() => {
    if (draft === value || draft === savedText) return;
    const timer = window.setTimeout(commit, DESCRIPTION_SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [draft, value, savedText]);

  const status: Status = saving
    ? 'saving'
    : failed
      ? 'error'
      : draft !== value && draft !== savedText
        ? 'dirty'
        : savedAt
          ? 'saved'
          : 'idle';
  const text =
    status === 'saving'
      ? t('notes.save.saving')
      : status === 'error'
        ? t('notes.save.error')
        : status === 'dirty'
          ? t('notes.save.dirty')
          : status === 'saved' && savedAt
            ? t('notes.save.saved', { time: utcToLocalParts(savedAt.toISOString(), timezone).time })
            : '';

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        className="min-h-28 resize-none"
      />
      <p
        role="status"
        aria-live="polite"
        data-testid="project-desc-status"
        className={cn(
          'flex min-h-4 items-center gap-2 text-xs tabular-nums',
          status === 'error' ? 'text-danger' : 'text-muted',
        )}
      >
        <span>{text}</span>
        {status === 'error' && (
          <button
            type="button"
            onClick={commit}
            className="rounded border border-danger px-1.5 py-0.5 text-danger hover:bg-danger/10"
          >
            {t('notes.save.retry')}
          </button>
        )}
      </p>
    </div>
  );
}

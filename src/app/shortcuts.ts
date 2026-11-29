import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateNoteAndOpen } from '@/modules/notes/hooks';
import { appQuit } from '@/lib/ipc/commands';
import { useUiStore } from './ui-store';

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

const GOTO: Record<string, string> = {
  '1': '/today',
  '2': '/inbox',
  '3': '/tasks',
  '4': '/calendar',
  '5': '/notes',
  ',': '/settings',
};

/**
 * Phím tắt trong app (spec 4.6): Ctrl+1 Today, Ctrl+2 Inbox, Ctrl+3 Tasks, Ctrl+4 Calendar, Ctrl+5 Notes, Ctrl+K palette, Ctrl+N tạo Task (ở trang Notes: tạo ghi chú), Ctrl+, Settings, Ctrl+Q thoát.
 * Khi đang gõ chỉ chạy Ctrl+K, Ctrl+Q, Ctrl+1…5, Ctrl+, (và Ctrl+N ở trang Notes); các phím khác bị chặn.
 */
export function useAppShortcuts() {
  const navigate = useNavigate();
  const createNote = useCreateNoteAndOpen();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
      if (e.key.toLowerCase() === 'q') {
        e.preventDefault();
        void appQuit();
        return;
      }
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useUiStore.getState().setPaletteOpen(true);
        return;
      }
      const onNotes = window.location.pathname.startsWith('/notes');
      if (onNotes && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        createNote();
        return;
      }
      // Ctrl+1…5 và Ctrl+, không xung đột với việc gõ chữ nên chạy cả khi đang ở ô nhập / trình soạn thảo (UX-09).
      const dest = GOTO[e.key];
      if (dest) {
        e.preventDefault();
        void navigate(dest);
        return;
      }
      if (isTyping(e.target)) return;
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        useUiStore.getState().setCreateTaskOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, createNote]);
}

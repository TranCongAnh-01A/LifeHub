import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Providers } from '../../app/providers';
import type { InboxItem } from '../../lib/ipc/bindings/InboxItem';
import {
  inboxConvertToTask,
  inboxCreate,
  inboxList,
  inboxUndoConvertToTask,
  settingsGet,
} from '../../lib/ipc/commands';
import { toast } from 'sonner';
import { InboxPage } from './InboxPage';

vi.mock('../../lib/ipc/commands', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/ipc/commands')>()),
  inboxList: vi.fn(),
  inboxCreate: vi.fn(),
  settingsGet: vi.fn(),
  inboxConvertToTask: vi.fn(),
  inboxUndoConvertToTask: vi.fn(),
}));
vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));
vi.mock('../../lib/ipc/events', () => ({
  onEntityChanged: vi.fn(() => Promise.resolve(() => {})),
}));

const item = (id: string, content: string): InboxItem => ({
  id,
  content,
  status: 'Open',
  createdAt: '2026-11-26T00:00:00.000Z',
});

function renderPage() {
  render(
    <Providers>
      <MemoryRouter>
        <InboxPage />
      </MemoryRouter>
    </Providers>,
  );
}

describe('InboxPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(settingsGet).mockRejectedValue(new Error('chưa có settings'));
  });

  it('hiện danh sách từ core', async () => {
    vi.mocked(inboxList).mockResolvedValue([item('1', 'mua sữa'), item('2', 'gọi khách')]);
    renderPage();
    expect(await screen.findByText('mua sữa')).toBeInTheDocument();
    expect(screen.getByText('gọi khách')).toBeInTheDocument();
  });

  it('hiện trạng thái trống', async () => {
    vi.mocked(inboxList).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('Inbox trống.')).toBeInTheDocument();
  });

  it('gửi nội dung và tải lại danh sách khi thêm', async () => {
    vi.mocked(inboxList)
      .mockResolvedValueOnce([])
      .mockResolvedValue([item('1', 'việc mới')]);
    vi.mocked(inboxCreate).mockResolvedValue(item('1', 'việc mới'));
    renderPage();
    await screen.findByText('Inbox trống.');
    await userEvent.type(screen.getByLabelText('Thêm vào Inbox'), 'việc mới');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    expect(vi.mocked(inboxCreate).mock.calls[0]?.[0]).toBe('việc mới');
    await waitFor(() => expect(screen.getByText('việc mới')).toBeInTheDocument());
  });

  it('hiện lỗi từ core', async () => {
    vi.mocked(inboxList).mockResolvedValue([]);
    vi.mocked(inboxCreate).mockRejectedValue({
      code: 'VALIDATION',
      message: 'Nội dung không được để trống',
    });
    renderPage();
    await screen.findByText('Inbox trống.');
    await userEvent.type(screen.getByLabelText('Thêm vào Inbox'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Nội dung không được để trống');
  });

  describe('chuyển thành Task', () => {
    const task = { id: 't1', title: 'Dòng đầu' } as never;

    it('UX-03: nút "Thành Task" chuyển ngay, chỉ gửi tiêu đề = dòng đầu', async () => {
      vi.mocked(inboxList).mockResolvedValue([item('1', '  Dòng đầu \nphần còn lại')]);
      vi.mocked(inboxConvertToTask).mockResolvedValue(task);
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Thành Task' }));
      await waitFor(() =>
        expect(vi.mocked(inboxConvertToTask).mock.calls[0]).toEqual(['1', { title: 'Dòng đầu' }]),
      );
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('UX-04: toast có Hoàn tác (8 giây) và Mở; Hoàn tác gọi core với đúng id', async () => {
      vi.mocked(inboxList).mockResolvedValue([item('1', 'Việc')]);
      vi.mocked(inboxConvertToTask).mockResolvedValue(task);
      vi.mocked(inboxUndoConvertToTask).mockResolvedValue(item('1', 'Việc'));
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Thành Task' }));
      await waitFor(() => expect(toast.success).toHaveBeenCalled());
      const opts = vi.mocked(toast.success).mock.calls[0]?.[1] as unknown as {
        duration: number;
        action: { label: string; onClick: () => void };
        cancel: { label: string };
      };
      expect(opts.duration).toBe(8000);
      expect(opts.action.label).toBe('Hoàn tác');
      expect(opts.cancel.label).toBe('Mở');
      opts.action.onClick();
      await waitFor(() =>
        expect(vi.mocked(inboxUndoConvertToTask)).toHaveBeenCalledWith('1', 't1'),
      );
    });

    it('UX-05: lỗi không phải CONFLICT thì toast.error có mô tả', async () => {
      vi.mocked(inboxList).mockResolvedValue([item('1', 'Việc')]);
      vi.mocked(inboxConvertToTask).mockRejectedValue({ code: 'INTERNAL', message: 'đĩa đầy' });
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Thành Task' }));
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith('Có lỗi xảy ra', { description: 'đĩa đầy' }),
      );
    });

    it('menu "…" có "Tuỳ chỉnh rồi chuyển thành Task…" mở hộp thoại với tiêu đề điền sẵn', async () => {
      vi.mocked(inboxList).mockResolvedValue([item('1', 'Mua sữa')]);
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Thao tác với mục Inbox' }));
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Tuỳ chỉnh rồi chuyển thành Task…' }),
      );
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Mua sữa')).toBeInTheDocument();
    });
  });
});

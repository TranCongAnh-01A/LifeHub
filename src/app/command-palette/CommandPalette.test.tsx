import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
import { Providers } from '../providers';
import { useUiStore } from '../ui-store';
import { inboxCreate, projectList, search, settingsGet, taskCreate } from '@/lib/ipc/commands';
import { CommandPalette } from './CommandPalette';

vi.mock('@/lib/ipc/commands', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/ipc/commands')>()),
  search: vi.fn(),
  projectList: vi.fn(),
  settingsGet: vi.fn(),
  inboxCreate: vi.fn(),
  taskCreate: vi.fn(),
}));
vi.mock('@/lib/ipc/events', () => ({
  onEntityChanged: vi.fn(() => Promise.resolve(() => {})),
}));
vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

function renderPalette() {
  useUiStore.getState().setPaletteOpen(true);
  render(
    <Providers>
      <MemoryRouter>
        <CommandPalette />
      </MemoryRouter>
    </Providers>,
  );
}

describe('CommandPalette', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(settingsGet).mockRejectedValue(new Error('chưa có settings'));
    vi.mocked(projectList).mockResolvedValue([]);
    vi.mocked(search).mockResolvedValue([]);
  });

  it('UX-14: hiện phím tắt bên phải các lệnh Đi tới và Task mới', async () => {
    renderPalette();
    const today = await screen.findByRole('option', { name: /Hôm nay/ });
    expect(today).toHaveTextContent('Ctrl+1');
    expect(screen.getByRole('option', { name: /Cài đặt/ })).toHaveTextContent('Ctrl+,');
    expect(screen.getByRole('option', { name: /Task mới/ })).toHaveTextContent('Ctrl+N');
  });

  it('UX-14: không có kết quả thì đề xuất Thêm vào Inbox / Tạo Task từ chuỗi đang gõ', async () => {
    vi.mocked(inboxCreate).mockResolvedValue({} as never);
    renderPalette();
    await userEvent.type(await screen.findByRole('combobox'), 'zzzzqq');
    const inboxOpt = await screen.findByRole('option', { name: /Thêm vào Inbox: “zzzzqq”/ });
    expect(screen.getByRole('option', { name: /Tạo Task: “zzzzqq”/ })).toBeInTheDocument();
    await userEvent.click(inboxOpt);
    await waitFor(() => expect(vi.mocked(inboxCreate).mock.calls[0]?.[0]).toBe('zzzzqq'));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it('UX-14: "Tạo Task" gửi tiêu đề là chuỗi đang gõ', async () => {
    vi.mocked(taskCreate).mockResolvedValue({ id: 't1' } as never);
    renderPalette();
    await userEvent.type(await screen.findByRole('combobox'), 'zzzzqq');
    await userEvent.click(await screen.findByRole('option', { name: /Tạo Task: “zzzzqq”/ }));
    await waitFor(() =>
      expect(vi.mocked(taskCreate).mock.calls[0]?.[0]).toEqual({ title: 'zzzzqq' }),
    );
  });
});

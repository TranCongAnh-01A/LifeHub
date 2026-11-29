import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Providers } from '../../app/providers';
import { settingsGet } from '../../lib/ipc/commands';
import { ProjectDescriptionField } from './ProjectDescriptionField';

vi.mock('../../lib/ipc/commands', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/ipc/commands')>()),
  settingsGet: vi.fn(),
}));
vi.mock('../../lib/ipc/events', () => ({
  onEntityChanged: vi.fn(() => Promise.resolve(() => {})),
}));

function setup(onSave: (d: string) => Promise<unknown>) {
  render(
    <Providers>
      <ProjectDescriptionField id="d" label="Mô tả" value="" onSave={onSave} />
    </Providers>,
  );
}

describe('ProjectDescriptionField (UX-22)', () => {
  beforeEach(() => {
    vi.mocked(settingsGet).mockRejectedValue(new Error('chưa có settings'));
  });

  it('không có tay kéo; lưu khi blur và hiện "Đã lưu lúc"', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    setup(onSave);
    const box = screen.getByLabelText('Mô tả');
    expect(box.className).toContain('resize-none');
    expect(box.className).not.toContain('resize-y');
    await userEvent.type(box, 'ghi chú');
    expect(screen.getByTestId('project-desc-status')).toHaveTextContent('Chưa lưu…');
    await userEvent.tab();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('ghi chú'));
    await waitFor(() =>
      expect(screen.getByTestId('project-desc-status')).toHaveTextContent(/Đã lưu lúc \d{2}:\d{2}/),
    );
  });

  it('lỗi lưu hiện thông báo và nút Thử lại gọi lưu lần nữa', async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(undefined);
    setup(onSave);
    await userEvent.type(screen.getByLabelText('Mô tả'), 'a');
    await userEvent.tab();
    expect(await screen.findByText('Lỗi lưu, thử lại')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
  });
});

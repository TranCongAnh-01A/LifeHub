import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppShortcuts } from './shortcuts';
import { useUiStore } from './ui-store';

vi.mock('@/lib/ipc/commands', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/ipc/commands')>()),
  appQuit: vi.fn(),
}));

function Probe() {
  useAppShortcuts();
  const loc = useLocation();
  return (
    <div>
      <span data-testid="path">{loc.pathname}</span>
      <input aria-label="o-nhap" />
      <div contentEditable suppressContentEditableWarning aria-label="soan-thao" />
    </div>
  );
}

function setup() {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/today']}>
        <Probe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('useAppShortcuts', () => {
  beforeEach(() => useUiStore.getState().setCreateTaskOpen(false));

  it('Ctrl+1…5 và Ctrl+, chuyển trang cả khi đang gõ trong ô nhập (UX-09)', () => {
    const { getByLabelText, getByTestId } = setup();
    const input = getByLabelText('o-nhap');
    input.focus();
    const cases: [string, string][] = [
      ['2', '/inbox'],
      ['3', '/tasks'],
      ['4', '/calendar'],
      ['5', '/notes'],
      ['1', '/today'],
      [',', '/settings'],
    ];
    for (const [key, path] of cases) {
      fireEvent.keyDown(input, { key, ctrlKey: true });
      expect(getByTestId('path').textContent).toBe(path);
    }
  });

  it('Ctrl+2 chạy trong trình soạn thảo contentEditable', () => {
    const { getByLabelText, getByTestId } = setup();
    const ed = getByLabelText('soan-thao');
    // jsdom không tính isContentEditable: gán tường minh như trình duyệt.
    Object.defineProperty(ed, 'isContentEditable', { value: true });
    fireEvent.keyDown(ed, { key: '2', ctrlKey: true });
    expect(getByTestId('path').textContent).toBe('/inbox');
  });

  it('Ctrl+N bị chặn khi đang gõ nhưng chạy khi không gõ', () => {
    const { getByLabelText } = setup();
    fireEvent.keyDown(getByLabelText('o-nhap'), { key: 'n', ctrlKey: true });
    expect(useUiStore.getState().createTaskOpen).toBe(false);
    fireEvent.keyDown(document.body, { key: 'n', ctrlKey: true });
    expect(useUiStore.getState().createTaskOpen).toBe(true);
  });
});

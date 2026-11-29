import { render, screen } from '@testing-library/react';
import { Providers } from '../../app/providers';
import { PriorityBadge } from './parts';

describe('PriorityBadge (UX-13)', () => {
  it('không hiện chip khi là Trung bình (mặc định)', () => {
    const { container } = render(
      <Providers>
        <PriorityBadge priority="Medium" />
      </Providers>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ['Low', 'Thấp'],
    ['High', 'Cao'],
    ['Urgent', 'Khẩn cấp'],
  ] as const)('hiện chip %s', (priority, label) => {
    render(
      <Providers>
        <PriorityBadge priority={priority} />
      </Providers>,
    );
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

import type { Task } from '@/lib/ipc/contract';
import { buildTasksSearch, countExtraFilters, doneLast, parseTasksQuery } from './filters';

describe('bộ lọc Tasks trên URL', () => {
  it('đọc view, due, status, priority, tag, area, sort', () => {
    const q = parseTasksQuery(
      new URLSearchParams(
        'view=board&due=Overdue&status=Todo,Review&priority=High&tag=t1&area=a1&sort=DueDate&archived=1',
      ),
    );
    expect(q.view).toBe('board');
    expect(q.filter).toEqual({
      due: 'Overdue',
      status: ['Todo', 'Review'],
      priority: ['High'],
      tagId: 't1',
      areaId: 'a1',
      sort: 'DueDate',
      archived: true,
    });
  });

  it('bỏ qua giá trị không hợp lệ, mặc định là list', () => {
    const q = parseTasksQuery(new URLSearchParams('view=x&due=Foo&status=Nope&sort=Random'));
    expect(q).toEqual({ view: 'list', filter: {} });
  });

  it('ghi lại URL và đọc ngược cho kết quả như cũ', () => {
    const q = parseTasksQuery(new URLSearchParams('due=Today&status=Done&view=board'));
    const s = buildTasksSearch(q);
    expect(parseTasksQuery(new URLSearchParams(s.slice(1)))).toEqual(q);
    expect(buildTasksSearch({ view: 'list', filter: {} })).toBe('');
  });
});

describe('doneLast (UX-08)', () => {
  const mk = (id: string, status: Task['status']) => ({ id, status }) as Task;
  it('Task đã xong xuống cuối, giữ thứ tự trong từng nhóm', () => {
    const list = [mk('a', 'Done'), mk('b', 'Todo'), mk('c', 'Done'), mk('d', 'InProgress')];
    expect(doneLast(list).map((x) => x.id)).toEqual(['b', 'd', 'a', 'c']);
  });
  it('không đổi mảng gốc', () => {
    const list = [mk('a', 'Done'), mk('b', 'Todo')];
    doneLast(list);
    expect(list.map((x) => x.id)).toEqual(['a', 'b']);
  });
});

describe('countExtraFilters (UX-07)', () => {
  it('không tính chip hạn và sắp xếp Thủ công', () => {
    expect(countExtraFilters({ due: 'Today', sort: 'Manual' }, true)).toBe(0);
  });
  it('đếm trạng thái, ưu tiên, tag, lĩnh vực, sắp xếp, lưu trữ', () => {
    const f = {
      status: ['Todo' as const],
      priority: ['High' as const],
      tagId: 't',
      areaId: 'a',
      sort: 'DueDate' as const,
      archived: true,
    };
    expect(countExtraFilters(f, true)).toBe(6);
    expect(countExtraFilters(f, false)).toBe(5);
  });
});

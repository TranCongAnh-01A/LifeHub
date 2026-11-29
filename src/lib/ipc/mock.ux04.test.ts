import {
  mockInboxConvertToTask,
  mockInboxCreate,
  mockInboxList,
  mockInboxUndoConvertToTask,
  mockTaskList,
  mockTrashList,
} from './mock';

describe('mock inbox_undo_convert_to_task (UX-04)', () => {
  it('Task vào Thùng rác, mục Inbox về Open; hoàn tác lần hai hoặc sai task_id → CONFLICT', async () => {
    const item = await mockInboxCreate('Việc cần hoàn tác');
    const task = await mockInboxConvertToTask(item.id, { title: 'Việc cần hoàn tác' });

    await expect(mockInboxUndoConvertToTask(item.id, 'sai-id')).rejects.toMatchObject({
      code: 'CONFLICT',
    });

    const back = await mockInboxUndoConvertToTask(item.id, task.id);
    expect(back.status).toBe('Open');
    expect(back.convertedTaskId).toBeUndefined();
    expect((await mockInboxList('Open')).some((i) => i.id === item.id)).toBe(true);
    expect((await mockTaskList({})).some((t) => t.id === task.id)).toBe(false);
    expect((await mockTrashList()).some((i) => i.kind === 'Task' && i.id === task.id)).toBe(true);

    await expect(mockInboxUndoConvertToTask(item.id, task.id)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });
});

// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { createSyncStatus } from './sync-status';

describe('共用狀態列', () => {
  it('cloud 與 access-code 的狀態互不清掉對方', () => {
    const host = document.createElement('div');
    const status = createSyncStatus(host);
    status.cloud('雲端錯誤');
    status.accessCode('代碼錯誤');
    expect(host.textContent).toContain('雲端錯誤');
    expect(host.textContent).toContain('代碼錯誤');
    status.cloud('');
    expect(host.textContent).toContain('代碼錯誤');
    status.accessCode('');
    expect(host.textContent).toBe('');
  });
});

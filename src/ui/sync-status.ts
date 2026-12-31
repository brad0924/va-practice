import { el } from './dom';

/**
 * 畫面角落那一行小狀態字，雲端備份與存取代碼共用。
 *
 * 掛在畫面之外、不歸任何一個畫面管——換畫面時整個內容會被換掉，
 * 掛在裡面的話狀態會跟著閃掉。平常完全不出現，只在推不上去時才露臉。
 *
 * 兩個來源各記各的：一方成功把自己的狀態清掉時，不能連對方的錯誤一起清掉。
 * 兩邊都有話要講就一起顯示，不分先後。
 */
export interface SyncStatus {
  cloud(message: string): void;
  accessCode(message: string): void;
}

export function createSyncStatus(host: HTMLElement): SyncStatus {
  const node = el('p', 'sync-status');
  node.setAttribute('role', 'status');
  host.append(node);

  const messages = { cloud: '', accessCode: '' };
  const render = (): void => {
    node.textContent = [messages.cloud, messages.accessCode].filter(Boolean).join(' ');
  };

  return {
    cloud(message) {
      messages.cloud = message;
      render();
    },
    accessCode(message) {
      messages.accessCode = message;
      render();
    },
  };
}

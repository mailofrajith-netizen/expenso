import { apiClient } from './client';

export interface PushConfig {
  enabled:    boolean;
  public_key: string | null;
  /** Slot → "HH:MM" in `timezone`, e.g. { morning: '09:00', night: '22:00' } */
  schedule:   Record<string, string>;
  timezone:   string;
}

export const pushApi = {
  config: async (): Promise<PushConfig> => {
    const r = await apiClient.get<PushConfig>('/push/config');
    return r.data;
  },
  subscribe: async (sub: PushSubscriptionJSON, contentEncoding: string): Promise<void> => {
    await apiClient.post('/push/subscriptions', {
      endpoint: sub.endpoint,
      keys: sub.keys,
      content_encoding: contentEncoding,
    });
  },
  unsubscribe: async (endpoint: string): Promise<void> => {
    await apiClient.delete('/push/subscriptions', { data: { endpoint } });
  },
  test: async (): Promise<void> => {
    await apiClient.post('/push/test');
  },
};

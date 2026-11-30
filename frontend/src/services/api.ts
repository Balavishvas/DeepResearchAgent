import { Report, SystemSettings } from '../types';

const API_BASE = '/api';

export async function generateArchitecture(prompt: string): Promise<{ title: string; source: string }> {
  const response = await fetch(`${API_BASE}/diagrams/architecture`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === 'string' ? error.detail : 'Could not generate the diagram.');
  }
  return response.json();
}

export async function fetchReports(): Promise<Report[]> {
  const res = await fetch(`${API_BASE}/reports`);
  if (!res.ok) throw new Error('Failed to fetch reports');
  return res.json();
}

export async function fetchReport(id: string): Promise<Report> {
  const res = await fetch(`${API_BASE}/reports/${id}`);
  if (!res.ok) throw new Error('Failed to fetch report');
  return res.json();
}

export async function deleteReportApi(id: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/reports/${id}`, { method: 'DELETE' });
  return res.ok;
}

export async function fetchSettings(): Promise<SystemSettings> {
  const res = await fetch(`${API_BASE}/settings`);
  if (!res.ok) throw new Error('Failed to fetch settings');
  return res.json();
}

export async function updateSettings(settings: Record<string, any>): Promise<boolean> {
  const res = await fetch(`${API_BASE}/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  return res.ok;
}

export async function exportReportMarkdown(id: string): Promise<{ filename: string; content: string }> {
  const res = await fetch(`${API_BASE}/export/${id}`);
  if (!res.ok) throw new Error('Failed to export report');
  return res.json();
}

export class ResearchWebSocket {
  private ws: WebSocket | null = null;
  private onMessageCallback: (event: any) => void;
  private onErrorCallback?: (err: any) => void;

  constructor(
    onMessage: (event: any) => void,
    onError?: (err: any) => void
  ) {
    this.onMessageCallback = onMessage;
    this.onErrorCallback = onError;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws/research`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        resolve();
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          this.onMessageCallback(parsed);
        } catch (e) {
          console.error('Failed to parse WebSocket message', e);
        }
      };

      this.ws.onerror = (err) => {
        if (this.onErrorCallback) this.onErrorCallback(err);
        reject(err);
      };

      this.ws.onclose = () => {
        console.log('Research WebSocket disconnected');
      };
    });
  }

  send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.error('WebSocket is not open');
    }
  }

  close() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

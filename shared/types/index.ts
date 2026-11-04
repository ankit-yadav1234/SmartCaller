export type UserRole = 'ADMIN' | 'USER';
export type CallStatus = 'COMPLETED' | 'FAILED' | 'IN_PROGRESS' | 'QUEUED';
export type AgentStatus = 'ACTIVE' | 'INACTIVE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

export interface Agent {
  id: string;
  name: string;
  voiceProvider: string;
  language: string;
  script: string;
  status: AgentStatus;
  createdAt: Date;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  query?: string;
  source: string;
  createdAt: Date;
}

export interface Call {
  id: string;
  clientId: string;
  agentId: string;
  duration: number;
  status: CallStatus;
  recordingUrl?: string;
  transcript?: string;
  createdAt: Date;
}

export interface AnalyticsOverview {
  totalCalls: number;
  activeCalls: number;
  newClients: number;
  conversionRate: number;
}

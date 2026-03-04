export type Role = 'user' | 'assistant' | 'system';

export interface Message {
  role: Role;
  content: string;
}

export interface AskResponse {
  answer: string;
}

export interface IngestResponse {
  status: string;
}

export type LoadingState = 'idle' | 'ingesting' | 'asking';
export interface FileReference {
  id: string;
  name: string;
  type: string;
  size: number;
  data: string; // Base64
  mimeType: string;
}

export enum MessageRole {
  USER = 'user',
  MODEL = 'model',
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: number;
  isAudioPlaying?: boolean;
}

export interface AppState {
  files: FileReference[];
  messages: ChatMessage[];
  isLoading: boolean;
  isRecording: boolean;
  error: string | null;
}

export interface AudioConfig {
  voiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
}

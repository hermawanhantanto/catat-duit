export interface ChatSessionItem {
  id: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListChatSessionsResult {
  sessions: ChatSessionItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

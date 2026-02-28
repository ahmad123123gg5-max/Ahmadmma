
import { Injectable, signal, effect } from '@angular/core';

export interface Message {
  role: 'user' | 'model';
  text: string;
  files?: { data: string, mimeType: string, name: string }[];
}

export interface ConversationContext {
  specialization: string;
  subject: string;
  lesson: string;
  helpType: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  context?: ConversationContext;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private STORAGE_KEY = 'smartedge_chats_v1';
  
  conversations = signal<Conversation[]>([]);
  activeChatId = signal<string | null>(null);

  constructor() {
    this.loadFromStorage();
    
    // Auto-save effect whenever conversations change
    effect(() => {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.conversations()));
    });
  }

  private loadFromStorage() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        this.conversations.set(parsed);
        if (parsed.length > 0) {
          this.activeChatId.set(parsed[0].id);
        }
      } catch (e) {
        console.error('Failed to load chats', e);
      }
    }
  }

  createNewChat(initialTitle: string = 'محادثة جديدة', context?: ConversationContext) {
    const newChat: Conversation = {
      id: Date.now().toString(),
      title: initialTitle,
      messages: [],
      createdAt: Date.now(),
      context: context
    };
    this.conversations.update(list => [newChat, ...list]);
    this.activeChatId.set(newChat.id);
    return newChat;
  }

  updateActiveChatMessages(messages: Message[]) {
    const activeId = this.activeChatId();
    if (!activeId) return;

    this.conversations.update(list => list.map(c => {
      if (c.id === activeId) {
        // Update title based on first message if it's still default
        let newTitle = c.title;
        if (c.title === 'محادثة جديدة' && messages.length > 0) {
          newTitle = messages[0].text.substring(0, 30) + '...';
        }
        return { ...c, messages, title: newTitle };
      }
      return c;
    }));
  }

  deleteChat(id: string) {
    this.conversations.update(list => list.filter(c => c.id !== id));
    if (this.activeChatId() === id) {
      const remaining = this.conversations();
      this.activeChatId.set(remaining.length > 0 ? remaining[0].id : null);
    }
  }

  getActiveChat() {
    return this.conversations().find(c => c.id === this.activeChatId());
  }
}

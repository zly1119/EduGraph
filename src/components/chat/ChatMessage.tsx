import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Message } from '@/types/types';
import { Bot, User } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center my-4">
        <Badge variant="secondary" className="text-xs">
          {message.content}
        </Badge>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 mb-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div
        className={`flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full ${
          isUser ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <Card className={`flex-1 p-4 ${isUser ? 'bg-primary/5' : 'bg-card'}`}>
        <div className="prose prose-sm max-w-none dark:prose-invert">
          <div className="whitespace-pre-wrap break-words">{message.content}</div>
        </div>
        {message.metadata?.source && !isUser && (
          <div className="mt-2 pt-2 border-t border-border">
            <Badge variant="outline" className="text-xs">
              {message.metadata.source === 'graph'
                ? '📚 知识图谱'
                : message.metadata.source === 'llm'
                  ? '🤖 AI生成'
                  : '🔄 混合模式'}
            </Badge>
          </div>
        )}
      </Card>
    </div>
  );
}

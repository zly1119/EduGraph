import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { PageMeta } from '@/components/common/PageMeta';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { KnowledgePathDisplay } from '@/components/chat/KnowledgePathDisplay';
import { supabase } from '@/db/supabase';
import { createConversation, addMessage, getMessages } from '@/db/api';
import type { Message, KnowledgePath } from '@/types/types';
import { ArrowLeft, Send, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function QAModePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const subject = searchParams.get('subject') || '高等数学';

  const [conversationId, setConversationId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPaths, setCurrentPaths] = useState<KnowledgePath[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // 初始化对话
  useEffect(() => {
    initConversation();
  }, []);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const initConversation = async () => {
    const conv = await createConversation(subject as '高等数学', 'qa');
    if (conv) {
      setConversationId(conv.id);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !conversationId || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);
    setCurrentPaths([]);

    try {
      // 添加用户消息
      const userMsg = await addMessage(conversationId, 'user', userMessage);
      if (userMsg) {
        setMessages((prev) => [...prev, userMsg]);
      }

      // 1. 尝试从Neo4j查询知识图谱路径
      let paths: KnowledgePath[] = [];
      let context = '';

      try {
        const { data: pathData, error: pathError } = await supabase.functions.invoke('neo4j-query', {
          body: {
            query: `
              MATCH p=(a:KnowledgeNode)-[*1..3]-(b:KnowledgeNode)
              WHERE a.subject = $subject AND (a.name CONTAINS $keyword OR b.name CONTAINS $keyword)
              RETURN p
              LIMIT 3
            `,
            parameters: {
              subject: subject,
              keyword: userMessage.slice(0, 20),
            },
          },
        });

        if (!pathError && pathData?.success && pathData?.data) {
          // 解析路径数据（这里简化处理，实际需要根据Neo4j返回格式解析）
          paths = [];
          context = '知识图谱检索成功';
        }
      } catch (error) {
        console.log('知识图谱查询失败，使用LLM兜底');
      }

      // 2. 调用LLM生成回答
      const history = messages.slice(-10).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const { data: llmData, error: llmError } = await supabase.functions.invoke('llm-chat', {
        body: {
          prompt: userMessage,
          context: context,
          history: history,
          temperature: 0.7,
          max_tokens: 2000,
        },
      });

      if (llmError) {
        throw new Error('AI服务暂时不可用，请稍后重试');
      }

      const assistantContent = llmData?.content || '抱歉，我无法回答这个问题。';
      const source = paths.length > 0 ? 'hybrid' : 'llm';

      // 添加助手消息
      const assistantMsg = await addMessage(conversationId, 'assistant', assistantContent, {
        paths: paths,
        source: source,
      });

      if (assistantMsg) {
        setMessages((prev) => [...prev, assistantMsg]);
        setCurrentPaths(paths);
      }
    } catch (error) {
      console.error('发送消息失败:', error);
      toast.error(error instanceof Error ? error.message : '发送失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = async () => {
    setMessages([]);
    setCurrentPaths([]);
    await initConversation();
    toast.success('对话已清空');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <PageMeta title={`问答模式 - ${subject}`} />
      <div className="flex flex-col h-screen bg-background">
        {/* 头部 */}
        <div className="border-b border-border bg-card">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold">问答模式</h1>
                <p className="text-sm text-muted-foreground">{subject}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">知识图谱增强</Badge>
              <Button variant="outline" size="sm" onClick={handleClear}>
                <Trash2 className="h-4 w-4 mr-2" />
                清空对话
              </Button>
            </div>
          </div>
        </div>

        {/* 消息区域 */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div ref={scrollRef} className="container mx-auto px-4 py-6 max-w-4xl">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className="text-6xl mb-4">💡</div>
                  <h2 className="text-2xl font-bold mb-2">开始提问吧</h2>
                  <p className="text-muted-foreground mb-6 max-w-md">
                    我可以帮你解答高等数学问题、解释知识点关联关系，还可以为你出题练习
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
                    <Card
                      className="p-4 cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => setInput('极限的定义是什么？')}
                    >
                      <p className="text-sm">极限的定义是什么？</p>
                    </Card>
                    <Card
                      className="p-4 cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => setInput('洛必达法则的适用条件有哪些？')}
                    >
                      <p className="text-sm">洛必达法则的适用条件有哪些？</p>
                    </Card>
                    <Card
                      className="p-4 cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => setInput('给我出一道关于导数的题目')}
                    >
                      <p className="text-sm">给我出一道关于导数的题目</p>
                    </Card>
                    <Card
                      className="p-4 cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => setInput('微分和导数有什么关系？')}
                    >
                      <p className="text-sm">微分和导数有什么关系？</p>
                    </Card>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg) => (
                    <div key={msg.id}>
                      <ChatMessage message={msg} />
                      {msg.role === 'assistant' && msg.metadata?.paths && (
                        <KnowledgePathDisplay paths={msg.metadata.paths as KnowledgePath[]} />
                      )}
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                      </div>
                      <Card className="flex-1 p-4">
                        <p className="text-sm text-muted-foreground">正在思考...</p>
                      </Card>
                    </div>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* 输入区域 */}
        <div className="border-t border-border bg-card">
          <div className="container mx-auto px-4 py-4 max-w-4xl">
            <div className="flex gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入你的问题... (Shift+Enter 换行，Enter 发送)"
                className="min-h-[60px] max-h-[200px] resize-none"
                disabled={isLoading}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="lg"
                className="px-6"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              💡 提示：你可以询问知识点、请求出题、或探讨知识点之间的关系
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

import { supabase } from '@/db/supabase';
import type {
  Conversation,
  Message,
  StudyPlan,
  KnowledgeNode,
  Subject,
  Mode,
  LearningState,
  MessageRole,
} from '@/types/types';

// ==================== 对话相关 ====================

// 创建新对话
export async function createConversation(subject: Subject, mode: Mode): Promise<Conversation | null> {
  const { data, error } = await supabase
    .from('conversations')
    .insert({ subject, mode })
    .select()
    .maybeSingle();

  if (error) {
    console.error('创建对话失败:', error);
    return null;
  }
  return data;
}

// 获取对话历史
export async function getConversation(id: string): Promise<Conversation | null> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('获取对话失败:', error);
    return null;
  }
  return data;
}

// 添加消息
export async function addMessage(
  conversation_id: string,
  role: MessageRole,
  content: string,
  metadata?: Record<string, unknown>
): Promise<Message | null> {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id,
      role,
      content,
      metadata: metadata || {},
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('添加消息失败:', error);
    return null;
  }
  return data;
}

// 获取对话消息列表
export async function getMessages(conversation_id: string, limit = 50): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversation_id)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) {
    console.error('获取消息列表失败:', error);
    return [];
  }
  return Array.isArray(data) ? data : [];
}

// 删除对话
export async function deleteConversation(id: string): Promise<boolean> {
  const { error } = await supabase.from('conversations').delete().eq('id', id);

  if (error) {
    console.error('删除对话失败:', error);
    return false;
  }
  return true;
}

// ==================== 学习计划相关 ====================

// 创建学习计划
export async function createStudyPlan(
  subject: Subject,
  learning_state: LearningState,
  plan_content: Record<string, unknown>
): Promise<StudyPlan | null> {
  const { data, error } = await supabase
    .from('study_plans')
    .insert({
      subject,
      learning_state,
      plan_content,
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('创建学习计划失败:', error);
    return null;
  }
  return data;
}

// 获取最新学习计划
export async function getLatestStudyPlan(
  subject: Subject,
  learning_state: LearningState
): Promise<StudyPlan | null> {
  const { data, error } = await supabase
    .from('study_plans')
    .select('*')
    .eq('subject', subject)
    .eq('learning_state', learning_state)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('获取学习计划失败:', error);
    return null;
  }
  return data;
}

// ==================== 知识节点相关 ====================

// 获取所有章节（按章节分组）
export async function getChapters(subject: Subject): Promise<Array<{ chapter: number; count: number }>> {
  const { data, error } = await supabase
    .from('knowledge_nodes')
    .select('chapter')
    .eq('subject', subject);

  if (error) {
    console.error('获取章节列表失败:', error);
    return [];
  }

  if (!Array.isArray(data)) return [];

  // 统计每章的知识点数量
  const chapterMap = new Map<number, number>();
  for (const item of data) {
    const count = chapterMap.get(item.chapter) || 0;
    chapterMap.set(item.chapter, count + 1);
  }

  return Array.from(chapterMap.entries())
    .map(([chapter, count]) => ({ chapter, count }))
    .sort((a, b) => a.chapter - b.chapter);
}

// 获取章节下的所有知识点
export async function getKnowledgeNodesByChapter(
  subject: Subject,
  chapter: number
): Promise<KnowledgeNode[]> {
  const { data, error } = await supabase
    .from('knowledge_nodes')
    .select('*')
    .eq('subject', subject)
    .eq('chapter', chapter)
    .order('section', { ascending: true });

  if (error) {
    console.error('获取知识点列表失败:', error);
    return [];
  }
  return Array.isArray(data) ? data : [];
}

// 获取单个知识点
export async function getKnowledgeNode(id: string): Promise<KnowledgeNode | null> {
  const { data, error } = await supabase
    .from('knowledge_nodes')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('获取知识点失败:', error);
    return null;
  }
  return data;
}

// 创建知识点
export async function createKnowledgeNode(node: Partial<KnowledgeNode>): Promise<KnowledgeNode | null> {
  const { data, error } = await supabase
    .from('knowledge_nodes')
    .insert(node)
    .select()
    .maybeSingle();

  if (error) {
    console.error('创建知识点失败:', error);
    return null;
  }
  return data;
}

// 更新知识点
export async function updateKnowledgeNode(
  id: string,
  updates: Partial<KnowledgeNode>
): Promise<KnowledgeNode | null> {
  const { data, error } = await supabase
    .from('knowledge_nodes')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    console.error('更新知识点失败:', error);
    return null;
  }
  return data;
}

// 删除知识点
export async function deleteKnowledgeNode(id: string): Promise<boolean> {
  const { error } = await supabase.from('knowledge_nodes').delete().eq('id', id);

  if (error) {
    console.error('删除知识点失败:', error);
    return false;
  }
  return true;
}

// 搜索知识点
export async function searchKnowledgeNodes(
  subject: Subject,
  keyword: string
): Promise<KnowledgeNode[]> {
  const { data, error } = await supabase
    .from('knowledge_nodes')
    .select('*')
    .eq('subject', subject)
    .ilike('name', `%${keyword}%`)
    .limit(20);

  if (error) {
    console.error('搜索知识点失败:', error);
    return [];
  }
  return Array.isArray(data) ? data : [];
}

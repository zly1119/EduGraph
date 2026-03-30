// 学科类型
export type Subject = '高等数学' | '大学物理';

// 模式类型
export type Mode = 'qa' | 'guide';

// 学习状态类型
export type LearningState = 'beginner' | 'exam' | 'quick';

// 消息角色类型
export type MessageRole = 'user' | 'assistant' | 'system';

// 对话记录
export interface Conversation {
  id: string;
  subject: Subject;
  mode: Mode;
  created_at: string;
  updated_at: string;
}

// 消息
export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  metadata?: MessageMetadata;
  created_at: string;
}

// 消息元数据
export interface MessageMetadata {
  paths?: KnowledgePath[];
  source?: 'graph' | 'llm' | 'hybrid';
  question_type?: 'knowledge' | 'exercise' | 'general';
  exercise?: Exercise;
}

// 知识图谱路径
export interface KnowledgePath {
  nodes: KnowledgeNode[];
  relationships: Relationship[];
  relevance_score?: number;
}

// 知识节点
export interface KnowledgeNode {
  id: string;
  neo4j_id?: string;
  name: string;
  subject: Subject;
  chapter: number;
  section: number;
  content?: string;
  image_url?: string;
  examples?: Example[];
}

// 关系
export interface Relationship {
  type: string;
  from_node: string;
  to_node: string;
  description?: string;
}

// 例题
export interface Example {
  question: string;
  answer: string;
  explanation?: string;
}

// 练习题
export interface Exercise {
  id: string;
  type: 'choice' | 'fill' | 'calculate';
  question: string;
  options?: string[];
  answer: string;
  explanation?: string;
  knowledge_node?: string;
}

// 学习计划
export interface StudyPlan {
  id: string;
  subject: Subject;
  learning_state: LearningState;
  plan_content: StudyPlanContent;
  created_at: string;
}

// 学习计划内容
export interface StudyPlanContent {
  analysis: string;
  recommended_chapters: ChapterRecommendation[];
  total_estimated_hours: number;
  tips: string[];
}

// 章节推荐
export interface ChapterRecommendation {
  chapter: number;
  name: string;
  priority: 'high' | 'medium' | 'low';
  focus_points: string[];
  estimated_hours: number;
  sections: number[];
}

// 章节信息
export interface Chapter {
  chapter: number;
  name: string;
  description?: string;
  knowledge_count: number;
  sections: Section[];
}

// 小节信息
export interface Section {
  section: number;
  name: string;
  knowledge_nodes: KnowledgeNode[];
}

// Neo4j 查询请求
export interface Neo4jQueryRequest {
  query: string;
  parameters?: Record<string, unknown>;
}

// Neo4j 查询响应
export interface Neo4jQueryResponse {
  success: boolean;
  data?: unknown;
  paths?: KnowledgePath[];
  error?: string;
}

// LLM 请求
export interface LLMRequest {
  prompt: string;
  context?: string;
  history?: Message[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

// LLM 响应
export interface LLMResponse {
  success: boolean;
  content?: string;
  error?: string;
}

// 出题请求
export interface GenerateExerciseRequest {
  knowledge_node: string;
  type?: 'choice' | 'fill' | 'calculate';
  difficulty?: 'easy' | 'medium' | 'hard';
}

// 出题响应
export interface GenerateExerciseResponse {
  success: boolean;
  exercise?: Exercise;
  error?: string;
  retry_count?: number;
}

// 流式生成状态
export interface StreamingState {
  step: number;
  total_steps: number;
  current_step_name: string;
  content: string;
  completed: boolean;
}

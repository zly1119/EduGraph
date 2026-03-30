-- 对话历史表
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL DEFAULT '高等数学',
  mode TEXT NOT NULL CHECK (mode IN ('qa', 'guide')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 对话消息表
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 知识图谱路径缓存表（用于缓存Neo4j查询结果）
CREATE TABLE IF NOT EXISTS knowledge_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '高等数学',
  paths JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days')
);

-- 学习计划表
CREATE TABLE IF NOT EXISTS study_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL DEFAULT '高等数学',
  learning_state TEXT NOT NULL CHECK (learning_state IN ('beginner', 'exam', 'quick')),
  plan_content JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 知识点本地缓存表（用于快速查询，与Neo4j同步）
CREATE TABLE IF NOT EXISTS knowledge_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  neo4j_id TEXT UNIQUE,
  name TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '高等数学',
  chapter INTEGER NOT NULL,
  section INTEGER NOT NULL,
  content TEXT,
  image_url TEXT,
  examples JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_conversations_subject ON conversations(subject);
CREATE INDEX IF NOT EXISTS idx_conversations_mode ON conversations(mode);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_knowledge_paths_query ON knowledge_paths(query_text);
CREATE INDEX IF NOT EXISTS idx_knowledge_paths_expires ON knowledge_paths(expires_at);
CREATE INDEX IF NOT EXISTS idx_study_plans_subject ON study_plans(subject);
CREATE INDEX IF NOT EXISTS idx_knowledge_nodes_subject ON knowledge_nodes(subject);
CREATE INDEX IF NOT EXISTS idx_knowledge_nodes_chapter ON knowledge_nodes(chapter, section);

-- 创建图片存储桶
INSERT INTO storage.buckets (id, name, public)
VALUES ('app-am4j7pugem81_knowledge_images', 'app-am4j7pugem81_knowledge_images', true)
ON CONFLICT (id) DO NOTHING;

-- 设置存储桶策略（允许所有人上传和读取）
CREATE POLICY "Allow public upload"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'app-am4j7pugem81_knowledge_images');

CREATE POLICY "Allow public read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'app-am4j7pugem81_knowledge_images');

CREATE POLICY "Allow public delete"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'app-am4j7pugem81_knowledge_images');
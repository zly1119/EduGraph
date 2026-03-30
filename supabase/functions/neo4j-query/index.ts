import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Neo4jQueryRequest {
  query: string;
  parameters?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { query, parameters = {} } = await req.json() as Neo4jQueryRequest;

    // 获取Neo4j连接信息
    const NEO4J_URI = Deno.env.get('NEO4J_URI');
    const NEO4J_USERNAME = Deno.env.get('NEO4J_USERNAME');
    const NEO4J_PASSWORD = Deno.env.get('NEO4J_PASSWORD');

    if (!NEO4J_URI || !NEO4J_USERNAME || !NEO4J_PASSWORD) {
      throw new Error('Neo4j连接信息未配置');
    }

    // 使用fetch调用Neo4j HTTP API
    const neo4jUrl = NEO4J_URI.replace('neo4j+s://', 'https://').replace(':7687', ':7473');
    const auth = btoa(`${NEO4J_USERNAME}:${NEO4J_PASSWORD}`);

    const response = await fetch(`${neo4jUrl}/db/neo4j/tx/commit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${auth}`,
      },
      body: JSON.stringify({
        statements: [
          {
            statement: query,
            parameters: parameters,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Neo4j查询失败: ${errorText}`);
    }

    const result = await response.json();

    // 检查是否有错误
    if (result.errors && result.errors.length > 0) {
      throw new Error(`Neo4j查询错误: ${JSON.stringify(result.errors)}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: result.results[0],
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Neo4j查询错误:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface LLMRequest {
  prompt: string;
  context?: string;
  history?: Array<{ role: string; content: string }>;
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const {
      prompt,
      context = '',
      history = [],
      temperature = 0.7,
      max_tokens = 2000,
      stream = false,
    } = await req.json() as LLMRequest;

    // 获取LLM配置
    const LLM_API_KEY = Deno.env.get('LLM_API_KEY');
    const LLM_API_URL = Deno.env.get('LLM_API_URL');
    const LLM_MODEL = Deno.env.get('LLM_MODEL') || 'gpt-3.5-turbo';

    if (!LLM_API_KEY || !LLM_API_URL) {
      throw new Error('LLM服务未配置');
    }

    // 构建消息列表
    const messages = [
      {
        role: 'system',
        content: '你是一个专业的高等数学教学助手，擅长解释数学概念、解答问题和出题。请用清晰、准确的语言回答学生的问题。',
      },
    ];

    // 添加上下文
    if (context) {
      messages.push({
        role: 'system',
        content: `以下是相关的知识图谱信息：\n${context}`,
      });
    }

    // 添加历史对话（最多保留最近5轮）
    const recentHistory = history.slice(-10); // 5轮对话 = 10条消息
    messages.push(...recentHistory);

    // 添加当前问题
    messages.push({
      role: 'user',
      content: prompt,
    });

    // 调用LLM API
    const response = await fetch(LLM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        messages: messages,
        temperature: temperature,
        max_tokens: max_tokens,
        stream: stream,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`LLM调用失败: ${errorText}`);
    }

    if (stream) {
      // 流式响应
      return new Response(response.body, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/event-stream',
        },
      });
    }

    // 非流式响应
    const result = await response.json();
    const content = result.choices?.[0]?.message?.content || '';

    return new Response(
      JSON.stringify({
        success: true,
        content: content,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('LLM调用错误:', error);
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

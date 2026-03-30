const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GenerateStudyPlanRequest {
  subject: string;
  learning_state: 'beginner' | 'exam' | 'quick';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { subject, learning_state } = await req.json() as GenerateStudyPlanRequest;

    // 获取LLM配置
    const LLM_API_KEY = Deno.env.get('LLM_API_KEY');
    const LLM_API_URL = Deno.env.get('LLM_API_URL');
    const LLM_MODEL = Deno.env.get('LLM_MODEL') || 'gpt-3.5-turbo';

    if (!LLM_API_KEY || !LLM_API_URL) {
      throw new Error('LLM服务未配置');
    }

    // 高等数学12章信息
    const chapters = [
      { chapter: 1, name: '函数与极限' },
      { chapter: 2, name: '导数与微分' },
      { chapter: 3, name: '微分中值定理与导数的应用' },
      { chapter: 4, name: '不定积分' },
      { chapter: 5, name: '定积分' },
      { chapter: 6, name: '定积分的应用' },
      { chapter: 7, name: '微分方程' },
      { chapter: 8, name: '向量代数与空间解析几何' },
      { chapter: 9, name: '多元函数微分法及其应用' },
      { chapter: 10, name: '重积分' },
      { chapter: 11, name: '曲线积分与曲面积分' },
      { chapter: 12, name: '无穷级数' },
    ];

    const stateMap = {
      beginner: '初学者（系统学习，打好基础）',
      exam: '应对考试（重点突破，强化练习）',
      quick: '需要速成（快速掌握核心内容）',
    };

    // 构建提示词
    const prompt = `请为${stateMap[learning_state]}制定一份${subject}学习计划。

学科章节信息：
${chapters.map(ch => `第${ch.chapter}章：${ch.name}`).join('\n')}

请按照以下步骤生成学习计划，每个步骤用"【步骤X】"标记：

【步骤1】分析学习状态
分析"${stateMap[learning_state]}"的学习特点和需求

【步骤2】梳理核心章节
根据学习状态，梳理需要重点学习的章节

【步骤3】制定学习路径
给出具体的学习顺序和每章的学习重点

【步骤4】生成完整计划
以JSON格式输出完整的学习计划，格式如下：
{
  "analysis": "学习状态分析",
  "recommended_chapters": [
    {
      "chapter": 1,
      "name": "章节名称",
      "priority": "high/medium/low",
      "focus_points": ["重点1", "重点2"],
      "estimated_hours": 10,
      "sections": [1, 2, 3]
    }
  ],
  "total_estimated_hours": 100,
  "tips": ["学习建议1", "学习建议2"]
}

请确保计划具有针对性和可操作性。`;

    // 调用LLM生成学习计划（流式输出）
    const response = await fetch(LLM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        messages: [
          {
            role: 'system',
            content: '你是一个专业的高等数学学习规划师，擅长根据学生的学习状态制定个性化学习计划。',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 3000,
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new Error('LLM调用失败');
    }

    // 返回流式响应
    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
      },
    });
  } catch (error) {
    console.error('生成学习计划错误:', error);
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

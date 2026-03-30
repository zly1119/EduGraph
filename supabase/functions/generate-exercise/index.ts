const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GenerateExerciseRequest {
  knowledge_node: string;
  knowledge_content?: string;
  type?: 'choice' | 'fill' | 'calculate';
  difficulty?: 'easy' | 'medium' | 'hard';
}

interface Exercise {
  type: string;
  question: string;
  options?: string[];
  answer: string;
  explanation?: string;
}

// 验证题目答案的一致性
async function validateExercise(exercise: Exercise, apiKey: string, apiUrl: string, model: string): Promise<{ valid: boolean; reason?: string }> {
  const validatePrompt = `请验证以下题目的答案是否正确：

题目类型：${exercise.type === 'choice' ? '选择题' : exercise.type === 'fill' ? '填空题' : '计算题'}
题目：${exercise.question}
${exercise.options ? `选项：\n${exercise.options.map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`).join('\n')}` : ''}
给出的答案：${exercise.answer}

请判断答案是否正确，只回答"正确"或"错误：[原因]"。`;

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: 'system',
          content: '你是一个严格的数学题目审核员，负责验证题目答案的正确性。',
        },
        {
          role: 'user',
          content: validatePrompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    return { valid: false, reason: '验证服务调用失败' };
  }

  const result = await response.json();
  const validationResult = result.choices?.[0]?.message?.content || '';

  if (validationResult.includes('正确')) {
    return { valid: true };
  }

  return { valid: false, reason: validationResult };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const {
      knowledge_node,
      knowledge_content = '',
      type = 'choice',
      difficulty = 'medium',
    } = await req.json() as GenerateExerciseRequest;

    // 获取LLM配置
    const LLM_API_KEY = Deno.env.get('LLM_API_KEY');
    const LLM_API_URL = Deno.env.get('LLM_API_URL');
    const LLM_MODEL = Deno.env.get('LLM_MODEL') || 'gpt-3.5-turbo';

    if (!LLM_API_KEY || !LLM_API_URL) {
      throw new Error('LLM服务未配置');
    }

    const maxRetries = 3;
    let retryCount = 0;
    let lastError = '';

    while (retryCount < maxRetries) {
      // 构建出题提示词
      const typeMap = {
        choice: '选择题（4个选项，只有一个正确答案）',
        fill: '填空题',
        calculate: '计算题',
      };

      const difficultyMap = {
        easy: '简单',
        medium: '中等',
        hard: '困难',
      };

      let prompt = `请根据以下知识点出一道${difficultyMap[difficulty]}难度的${typeMap[type]}：

知识点：${knowledge_node}
${knowledge_content ? `知识点内容：${knowledge_content}` : ''}

要求：
1. 题目要清晰明确，符合高等数学的规范
2. 答案要准确无误
3. 提供详细的解析过程
4. 以JSON格式返回，格式如下：
${type === 'choice' ? `{
  "question": "题目内容",
  "options": ["选项A", "选项B", "选项C", "选项D"],
  "answer": "A",
  "explanation": "解析内容"
}` : `{
  "question": "题目内容",
  "answer": "答案",
  "explanation": "解析内容"
}`}`;

      // 如果是重试，添加错误反馈
      if (retryCount > 0) {
        prompt += `\n\n注意：上一次生成的题目存在问题：${lastError}，请重新生成一道正确的题目。`;
      }

      // 调用LLM生成题目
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
              content: '你是一个专业的高等数学出题专家，擅长根据知识点设计高质量的练习题。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.8,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        throw new Error('LLM调用失败');
      }

      const result = await response.json();
      const content = result.choices?.[0]?.message?.content || '';

      // 解析JSON
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        retryCount++;
        lastError = 'JSON格式解析失败';
        continue;
      }

      const exercise: Exercise = JSON.parse(jsonMatch[0]);
      exercise.type = type;

      // 验证题目答案
      const validation = await validateExercise(exercise, LLM_API_KEY, LLM_API_URL, LLM_MODEL);

      if (validation.valid) {
        // 验证通过，返回题目
        return new Response(
          JSON.stringify({
            success: true,
            exercise: exercise,
            retry_count: retryCount,
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      // 验证失败，记录错误并重试
      lastError = validation.reason || '答案验证失败';
      retryCount++;
    }

    // 超过最大重试次数
    return new Response(
      JSON.stringify({
        success: false,
        error: '题目生成失败，已达到最大重试次数',
        retry_count: retryCount,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('出题错误:', error);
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

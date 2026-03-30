import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageMeta } from '@/components/common/PageMeta';
import { StreamingOutput } from '@/components/guide/StreamingOutput';
import { ChapterCard } from '@/components/guide/ChapterCard';
import { supabase } from '@/db/supabase';
import { getChapters } from '@/db/api';
import type { LearningState, StudyPlanContent } from '@/types/types';
import { ArrowLeft, Sparkles, BookOpen, Target, Zap } from 'lucide-react';
import { toast } from 'sonner';

const CHAPTER_NAMES = [
  '函数与极限',
  '导数与微分',
  '微分中值定理与导数的应用',
  '不定积分',
  '定积分',
  '定积分的应用',
  '微分方程',
  '向量代数与空间解析几何',
  '多元函数微分法及其应用',
  '重积分',
  '曲线积分与曲面积分',
  '无穷级数',
];

export default function GuideModePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const subject = searchParams.get('subject') || '高等数学';

  const [selectedState, setSelectedState] = useState<LearningState | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamContent, setStreamContent] = useState('');
  const [currentStep, setCurrentStep] = useState('');
  const [currentStepNumber, setCurrentStepNumber] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [studyPlan, setStudyPlan] = useState<StudyPlanContent | null>(null);
  const [chapters, setChapters] = useState<Array<{ chapter: number; count: number }>>([]);

  useEffect(() => {
    loadChapters();
  }, []);

  const loadChapters = async () => {
    const data = await getChapters(subject as '高等数学');
    setChapters(data);
  };

  const handleStateSelect = async (state: LearningState) => {
    setSelectedState(state);
    setIsGenerating(true);
    setStreamContent('');
    setCurrentStep('');
    setCurrentStepNumber(0);
    setIsComplete(false);
    setStudyPlan(null);

    try {
      const { data, error } = await supabase.functions.invoke('generate-study-plan', {
        body: {
          subject: subject,
          learning_state: state,
        },
      });

      if (error) {
        throw new Error('学习计划生成失败');
      }

      // 处理流式响应
      if (data) {
        const reader = data.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let stepCount = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;

          // 检测步骤标记
          const stepMatch = buffer.match(/【步骤(\d+)】([^【]*)/g);
          if (stepMatch) {
            stepCount = stepMatch.length;
            setCurrentStepNumber(stepCount);
            const lastStep = stepMatch[stepMatch.length - 1];
            const stepName = lastStep.match(/】(.+)/)?.[1]?.trim() || '';
            setCurrentStep(stepName);
          }

          setStreamContent(buffer);
        }

        // 尝试解析JSON格式的学习计划
        const jsonMatch = buffer.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const plan = JSON.parse(jsonMatch[0]);
            setStudyPlan(plan);
          } catch (e) {
            console.error('解析学习计划JSON失败:', e);
          }
        }

        setIsComplete(true);
      }
    } catch (error) {
      console.error('生成学习计划失败:', error);
      toast.error('学习计划生成失败，请重试');
      setIsGenerating(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const learningStates = [
    {
      value: 'beginner' as LearningState,
      icon: BookOpen,
      title: '初学者',
      description: '系统学习，打好基础',
      color: 'text-blue-500',
    },
    {
      value: 'exam' as LearningState,
      icon: Target,
      title: '应对考试',
      description: '重点突破，强化练习',
      color: 'text-orange-500',
    },
    {
      value: 'quick' as LearningState,
      icon: Zap,
      title: '需要速成',
      description: '快速掌握核心内容',
      color: 'text-green-500',
    },
  ];

  return (
    <>
      <PageMeta title={`攻略模式 - ${subject}`} />
      <div className="min-h-screen bg-background">
        {/* 头部 */}
        <div className="border-b border-border bg-card">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold">攻略模式</h1>
                <p className="text-sm text-muted-foreground">{subject}</p>
              </div>
            </div>
            <Badge variant="outline" className="gap-1">
              <Sparkles className="h-3 w-3" />
              个性化学习计划
            </Badge>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8 max-w-6xl">
          <Tabs defaultValue="plan" className="space-y-6">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
              <TabsTrigger value="plan">学习计划</TabsTrigger>
              <TabsTrigger value="chapters">章节浏览</TabsTrigger>
            </TabsList>

            {/* 学习计划标签页 */}
            <TabsContent value="plan" className="space-y-6">
              {!selectedState && !isGenerating && (
                <div className="space-y-6">
                  <div className="text-center">
                    <h2 className="text-2xl font-bold mb-2">选择你的学习状态</h2>
                    <p className="text-muted-foreground">
                      我们将根据你的学习状态生成个性化学习计划
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {learningStates.map((state) => (
                      <Card
                        key={state.value}
                        className="cursor-pointer hover:shadow-lg transition-shadow border-primary/20"
                        onClick={() => handleStateSelect(state.value)}
                      >
                        <CardHeader>
                          <div className="flex flex-col items-center text-center gap-3">
                            <div
                              className={`flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 ${state.color}`}
                            >
                              <state.icon className="h-8 w-8" />
                            </div>
                            <div>
                              <CardTitle>{state.title}</CardTitle>
                              <CardDescription className="mt-2">
                                {state.description}
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {(isGenerating || streamContent) && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold">
                      {learningStates.find((s) => s.value === selectedState)?.title} 学习计划
                    </h2>
                    {isComplete && (
                      <Button variant="outline" onClick={() => setSelectedState(null)}>
                        重新生成
                      </Button>
                    )}
                  </div>
                  <StreamingOutput
                    content={streamContent}
                    isComplete={isComplete}
                    currentStep={currentStep}
                    currentStepNumber={currentStepNumber}
                    totalSteps={4}
                  />
                  {studyPlan && isComplete && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {studyPlan.recommended_chapters?.map((chapter) => (
                        <ChapterCard
                          key={chapter.chapter}
                          chapter={chapter.chapter}
                          name={chapter.name}
                          knowledgeCount={chapter.sections?.length || 0}
                          priority={chapter.priority}
                          onClick={() => navigate(`/chapter/${chapter.chapter}?subject=${subject}`)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* 章节浏览标签页 */}
            <TabsContent value="chapters" className="space-y-6">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold mb-2">高等数学章节目录</h2>
                <p className="text-muted-foreground">共 12 章，点击查看详细内容</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {CHAPTER_NAMES.map((name, index) => {
                  const chapter = index + 1;
                  const chapterData = chapters.find((c) => c.chapter === chapter);
                  return (
                    <ChapterCard
                      key={chapter}
                      chapter={chapter}
                      name={name}
                      knowledgeCount={chapterData?.count || 0}
                      onClick={() => navigate(`/chapter/${chapter}?subject=${subject}`)}
                    />
                  );
                })}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}

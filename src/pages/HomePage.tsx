import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BookOpen, MessageSquare, Map, Construction } from 'lucide-react';
import { PageMeta } from '@/components/common/PageMeta';

export default function HomePage() {
  const navigate = useNavigate();
  const [showPhysicsDialog, setShowPhysicsDialog] = useState(false);

  const handleSubjectClick = (subject: string) => {
    if (subject === '大学物理') {
      setShowPhysicsDialog(true);
    }
  };

  const handleModeSelect = (mode: 'qa' | 'guide') => {
    navigate(`/${mode}?subject=高等数学`);
  };

  return (
    <>
      <PageMeta title="EduGraph 教育问答系统" description="基于知识图谱的智能教育问答平台" />
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
        <div className="container mx-auto px-4 py-12 max-w-6xl">
          {/* 头部 */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              EduGraph 教育问答系统
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              基于知识图谱检索增强与大语言模型深度集成的智能教育平台
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              提供智能问答与个性化学习路径规划，助力高效掌握学科知识体系
            </p>
          </div>

          {/* 学科选择 */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold mb-6 text-center">选择学科</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              {/* 高等数学 */}
              <Card className="hover:shadow-lg transition-shadow border-primary/20">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle>高等数学</CardTitle>
                      <CardDescription>12章完整知识体系</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    涵盖函数、极限、导数、积分、微分方程等核心内容
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => handleModeSelect('qa')}
                      className="w-full"
                      variant="default"
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      问答模式
                    </Button>
                    <Button
                      onClick={() => handleModeSelect('guide')}
                      className="w-full"
                      variant="outline"
                    >
                      <Map className="h-4 w-4 mr-2" />
                      攻略模式
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* 大学物理 */}
              <Card
                className="hover:shadow-lg transition-shadow cursor-pointer opacity-60"
                onClick={() => handleSubjectClick('大学物理')}
              >
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Construction className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle>大学物理</CardTitle>
                      <CardDescription>建设中...</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    知识图谱正在建设中，敬请期待
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* 功能介绍 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <Card className="border-primary/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  问答模式
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>• 知识图谱路径查询辅助回答</p>
                <p>• LLM 深度理解与生成</p>
                <p>• 智能出题与答案验证</p>
                <p>• 多轮对话上下文保持</p>
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Map className="h-5 w-5 text-primary" />
                  攻略模式
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>• 个性化学习计划生成</p>
                <p>• 流式输出规划过程</p>
                <p>• 章节知识点结构化展示</p>
                <p>• 学习路径智能推荐</p>
              </CardContent>
            </Card>
          </div>

          {/* 管理入口 */}
          <div className="mt-12 text-center">
            <Button
              variant="outline"
              onClick={() => navigate('/manage')}
              className="gap-2"
            >
              <BookOpen className="h-4 w-4" />
              知识图谱管理
            </Button>
          </div>
        </div>
      </div>

      {/* 大学物理建设中弹窗 */}
      <Dialog open={showPhysicsDialog} onOpenChange={setShowPhysicsDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Construction className="h-5 w-5" />
              功能建设中
            </DialogTitle>
            <DialogDescription className="pt-4">
              大学物理知识图谱正在建设中，敬请期待！
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end">
            <Button onClick={() => setShowPhysicsDialog(false)}>知道了</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

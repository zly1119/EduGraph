import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PageMeta } from '@/components/common/PageMeta';
import { getKnowledgeNodesByChapter } from '@/db/api';
import type { KnowledgeNode } from '@/types/types';
import { ArrowLeft, ChevronLeft, ChevronRight, BookOpen, Link as LinkIcon } from 'lucide-react';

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

export default function ChapterDetailPage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const subject = searchParams.get('subject') || '高等数学';
  const chapter = Number.parseInt(chapterId || '1', 10);

  const [knowledgeNodes, setKnowledgeNodes] = useState<KnowledgeNode[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadKnowledgeNodes();
  }, [chapter]);

  const loadKnowledgeNodes = async () => {
    setIsLoading(true);
    const nodes = await getKnowledgeNodesByChapter(subject as '高等数学', chapter);
    setKnowledgeNodes(nodes);
    setIsLoading(false);
  };

  // 按小节分组
  const nodesBySection = knowledgeNodes.reduce(
    (acc, node) => {
      if (!acc[node.section]) {
        acc[node.section] = [];
      }
      acc[node.section].push(node);
      return acc;
    },
    {} as Record<number, KnowledgeNode[]>
  );

  const sections = Object.keys(nodesBySection)
    .map(Number)
    .sort((a, b) => a - b);

  const handlePrevChapter = () => {
    if (chapter > 1) {
      navigate(`/chapter/${chapter - 1}?subject=${subject}`);
    }
  };

  const handleNextChapter = () => {
    if (chapter < 12) {
      navigate(`/chapter/${chapter + 1}?subject=${subject}`);
    }
  };

  return (
    <>
      <PageMeta title={`第${chapter}章 ${CHAPTER_NAMES[chapter - 1]} - ${subject}`} />
      <div className="min-h-screen bg-background">
        {/* 头部 */}
        <div className="border-b border-border bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center gap-4 mb-4">
              <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="secondary">第 {chapter} 章</Badge>
                  <h1 className="text-xl font-bold">{CHAPTER_NAMES[chapter - 1]}</h1>
                </div>
                <p className="text-sm text-muted-foreground">
                  {knowledgeNodes.length} 个知识点
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevChapter}
                disabled={chapter === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                上一章
              </Button>
              <span className="text-sm text-muted-foreground">
                {chapter} / 12
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextChapter}
                disabled={chapter === 12}
              >
                下一章
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">加载中...</p>
            </div>
          ) : knowledgeNodes.length === 0 ? (
            <Card className="p-12 text-center">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">暂无知识点</h3>
              <p className="text-sm text-muted-foreground mb-4">
                该章节的知识点正在整理中
              </p>
              <Button variant="outline" onClick={() => navigate('/manage')}>
                前往管理页添加
              </Button>
            </Card>
          ) : (
            <Accordion type="multiple" className="space-y-4">
              {sections.map((section) => (
                <AccordionItem
                  key={section}
                  value={`section-${section}`}
                  className="border border-border rounded-lg px-4"
                >
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">第 {section} 节</Badge>
                      <span className="font-medium">
                        {nodesBySection[section].length} 个知识点
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-3 pt-3">
                      {nodesBySection[section].map((node) => (
                        <Card key={node.id} className="hover:shadow-md transition-shadow">
                          <CardHeader>
                            <CardTitle className="text-base flex items-center justify-between">
                              <span>{node.name}</span>
                              {node.neo4j_id && (
                                <Badge variant="secondary" className="text-xs gap-1">
                                  <LinkIcon className="h-3 w-3" />
                                  已关联
                                </Badge>
                              )}
                            </CardTitle>
                          </CardHeader>
                          {node.content && (
                            <CardContent>
                              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                {node.content}
                              </p>
                              {node.image_url && (
                                <img
                                  src={node.image_url}
                                  alt={node.name}
                                  className="mt-3 rounded-lg max-w-full h-auto"
                                />
                              )}
                              {node.examples && Array.isArray(node.examples) && node.examples.length > 0 && (
                                <div className="mt-4 space-y-2">
                                  <p className="text-sm font-medium">例题：</p>
                                  {node.examples.map((example, idx) => (
                                    <div key={idx} className="text-sm bg-muted p-3 rounded-lg">
                                      <p className="font-medium mb-1">{example.question}</p>
                                      <p className="text-muted-foreground">答案：{example.answer}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </CardContent>
                          )}
                        </Card>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
      </div>
    </>
  );
}

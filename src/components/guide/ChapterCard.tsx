import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, ChevronRight } from 'lucide-react';

interface ChapterCardProps {
  chapter: number;
  name: string;
  knowledgeCount: number;
  priority?: 'high' | 'medium' | 'low';
  onClick?: () => void;
}

export function ChapterCard({ chapter, name, knowledgeCount, priority, onClick }: ChapterCardProps) {
  const priorityColors = {
    high: 'bg-destructive/10 text-destructive border-destructive/20',
    medium: 'bg-primary/10 text-primary border-primary/20',
    low: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <Card
      className={`hover:shadow-md transition-shadow cursor-pointer ${priority ? priorityColors[priority] : ''}`}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <span className="text-lg font-bold">{chapter}</span>
            </div>
            <div>
              <CardTitle className="text-base">第{chapter}章</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{name}</p>
            </div>
          </div>
          {priority && (
            <Badge variant="outline" className="text-xs">
              {priority === 'high' ? '重点' : priority === 'medium' ? '一般' : '选学'}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BookOpen className="h-4 w-4" />
            <span>{knowledgeCount} 个知识点</span>
          </div>
          <Button variant="ghost" size="sm" onClick={onClick}>
            查看详情
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

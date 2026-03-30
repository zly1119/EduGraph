import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { KnowledgePath } from '@/types/types';
import { ArrowRight, BookOpen } from 'lucide-react';

interface KnowledgePathDisplayProps {
  paths: KnowledgePath[];
  onNodeClick?: (nodeId: string) => void;
}

export function KnowledgePathDisplay({ paths, onNodeClick }: KnowledgePathDisplayProps) {
  if (!paths || paths.length === 0) {
    return null;
  }

  return (
    <Card className="mt-4 border-primary/20">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <BookOpen className="h-4 w-4" />
          知识图谱路径
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {paths.map((path, pathIndex) => (
          <div key={pathIndex} className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="text-xs">
                路径 {pathIndex + 1}
              </Badge>
              {path.relevance_score && (
                <span>相关度: {(path.relevance_score * 100).toFixed(0)}%</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {path.nodes.map((node, nodeIndex) => (
                <div key={nodeIndex} className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 px-3 flex flex-col items-start gap-1"
                    onClick={() => onNodeClick?.(node.id)}
                  >
                    <span className="font-medium">{node.name}</span>
                    <span className="text-xs text-muted-foreground">
                      第{node.chapter}章 第{node.section}节
                    </span>
                  </Button>
                  {nodeIndex < path.nodes.length - 1 && (
                    <div className="flex flex-col items-center gap-1">
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      {path.relationships[nodeIndex] && (
                        <span className="text-xs text-muted-foreground max-w-[100px] text-center">
                          {path.relationships[nodeIndex].type}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

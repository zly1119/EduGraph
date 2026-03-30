import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface StreamingOutputProps {
  content: string;
  isComplete: boolean;
  currentStep?: string;
  totalSteps?: number;
  currentStepNumber?: number;
}

export function StreamingOutput({
  content,
  isComplete,
  currentStep,
  totalSteps,
  currentStepNumber,
}: StreamingOutputProps) {
  const [displayContent, setDisplayContent] = useState('');

  useEffect(() => {
    setDisplayContent(content);
  }, [content]);

  return (
    <Card className="p-6 space-y-4">
      {!isComplete && (
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              {currentStepNumber && totalSteps && (
                <Badge variant="secondary" className="text-xs">
                  步骤 {currentStepNumber}/{totalSteps}
                </Badge>
              )}
              {currentStep && (
                <span className="text-sm text-muted-foreground">{currentStep}</span>
              )}
            </div>
          </div>
        </div>
      )}
      <div className="prose prose-sm max-w-none dark:prose-invert">
        <div className="whitespace-pre-wrap break-words">{displayContent}</div>
      </div>
      {isComplete && (
        <div className="flex items-center gap-2 pt-4 border-t border-border">
          <Badge variant="outline" className="text-xs">
            ✓ 生成完成
          </Badge>
        </div>
      )}
    </Card>
  );
}

import HomePage from './pages/HomePage';
import QAModePage from './pages/QAModePage';
import GuideModePage from './pages/GuideModePage';
import ChapterDetailPage from './pages/ChapterDetailPage';
import KnowledgeManagePage from './pages/KnowledgeManagePage';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: '首页',
    path: '/',
    element: <HomePage />,
  },
  {
    name: '问答模式',
    path: '/qa',
    element: <QAModePage />,
  },
  {
    name: '攻略模式',
    path: '/guide',
    element: <GuideModePage />,
  },
  {
    name: '章节详情',
    path: '/chapter/:chapterId',
    element: <ChapterDetailPage />,
  },
  {
    name: '知识图谱管理',
    path: '/manage',
    element: <KnowledgeManagePage />,
  },
];

export default routes;

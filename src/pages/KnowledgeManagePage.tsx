import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageMeta } from '@/components/common/PageMeta';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/db/supabase';
import {
  searchKnowledgeNodes,
  createKnowledgeNode,
  updateKnowledgeNode,
  deleteKnowledgeNode,
} from '@/db/api';
import type { KnowledgeNode, Subject } from '@/types/types';
import { ArrowLeft, Plus, Search, Edit, Trash2, Save } from 'lucide-react';
import { toast } from 'sonner';

const formSchema = z.object({
  name: z.string().min(1, '知识点名称不能为空'),
  subject: z.enum(['高等数学', '大学物理']),
  chapter: z.coerce.number().min(1).max(12),
  section: z.coerce.number().min(1),
  content: z.string().optional(),
  neo4j_id: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function KnowledgeManagePage() {
  const navigate = useNavigate();
  const [nodes, setNodes] = useState<KnowledgeNode[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<KnowledgeNode | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      subject: '高等数学',
      chapter: 1,
      section: 1,
      content: '',
      neo4j_id: '',
    },
  });

  useEffect(() => {
    if (searchKeyword) {
      handleSearch();
    } else {
      setNodes([]);
    }
  }, [searchKeyword]);

  const handleSearch = async () => {
    if (!searchKeyword.trim()) {
      setNodes([]);
      return;
    }
    const results = await searchKnowledgeNodes('高等数学', searchKeyword);
    setNodes(results);
  };

  const handleCreate = () => {
    setEditingNode(null);
    form.reset({
      name: '',
      subject: '高等数学',
      chapter: 1,
      section: 1,
      content: '',
      neo4j_id: '',
    });
    setImageFile(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (node: KnowledgeNode) => {
    setEditingNode(node);
    form.reset({
      name: node.name,
      subject: node.subject,
      chapter: node.chapter,
      section: node.section,
      content: node.content || '',
      neo4j_id: node.neo4j_id || '',
    });
    setImageFile(null);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个知识点吗？')) return;

    const success = await deleteKnowledgeNode(id);
    if (success) {
      toast.success('删除成功');
      setNodes(nodes.filter((n) => n.id !== id));
    } else {
      toast.error('删除失败');
    }
  };

  const onSubmit = async (values: FormValues) => {
    try {
      let imageUrl = editingNode?.image_url;

      // 上传图片
      if (imageFile) {
        setUploading(true);
        const fileName = `${Date.now()}_${imageFile.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
        const { data, error } = await supabase.storage
          .from('app-am4j7pugem81_knowledge_images')
          .upload(fileName, imageFile, {
            cacheControl: '3600',
            upsert: false,
          });

        if (error) {
          toast.error('图片上传失败');
          setUploading(false);
          return;
        }

        const { data: urlData } = supabase.storage
          .from('app-am4j7pugem81_knowledge_images')
          .getPublicUrl(fileName);

        imageUrl = urlData.publicUrl;
        setUploading(false);
      }

      const nodeData: Partial<KnowledgeNode> = {
        ...values,
        image_url: imageUrl,
      };

      if (editingNode) {
        // 更新
        const updated = await updateKnowledgeNode(editingNode.id, nodeData);
        if (updated) {
          toast.success('更新成功');
          setNodes(nodes.map((n) => (n.id === editingNode.id ? updated : n)));
        } else {
          toast.error('更新失败');
        }
      } else {
        // 创建
        const created = await createKnowledgeNode(nodeData);
        if (created) {
          toast.success('创建成功');
          setNodes([created, ...nodes]);
        } else {
          toast.error('创建失败');
        }
      }

      setIsDialogOpen(false);
    } catch (error) {
      console.error('保存失败:', error);
      toast.error('保存失败');
    }
  };

  return (
    <>
      <PageMeta title="知识图谱管理" />
      <div className="min-h-screen bg-background">
        {/* 头部 */}
        <div className="border-b border-border bg-card">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold">知识图谱管理</h1>
                <p className="text-sm text-muted-foreground">管理知识点数据</p>
              </div>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  新增知识点
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingNode ? '编辑知识点' : '新增知识点'}
                  </DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>知识点名称 *</FormLabel>
                          <FormControl>
                            <Input placeholder="例如：极限的定义" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>学科 *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="高等数学">高等数学</SelectItem>
                                <SelectItem value="大学物理">大学物理</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="chapter"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>章 *</FormLabel>
                            <FormControl>
                              <Input type="number" min={1} max={12} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="section"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>节 *</FormLabel>
                            <FormControl>
                              <Input type="number" min={1} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="content"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>内容说明</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="知识点的详细说明..."
                              className="min-h-[100px]"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="neo4j_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Neo4j 节点 ID</FormLabel>
                          <FormControl>
                            <Input placeholder="可选，用于关联Neo4j图谱" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div>
                      <FormLabel>配图</FormLabel>
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        className="mt-2"
                      />
                      {editingNode?.image_url && !imageFile && (
                        <img
                          src={editingNode.image_url}
                          alt="当前图片"
                          className="mt-2 max-w-xs rounded-lg"
                        />
                      )}
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                      >
                        取消
                      </Button>
                      <Button type="submit" disabled={uploading}>
                        {uploading ? (
                          <>上传中...</>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            保存
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8 max-w-6xl">
          {/* 搜索 */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">搜索知识点</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="输入关键词搜索..."
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 结果列表 */}
          {nodes.length > 0 ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>知识点名称</TableHead>
                    <TableHead>学科</TableHead>
                    <TableHead>章节</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {nodes.map((node) => (
                    <TableRow key={node.id}>
                      <TableCell className="font-medium">{node.name}</TableCell>
                      <TableCell>{node.subject}</TableCell>
                      <TableCell>
                        第{node.chapter}章 第{node.section}节
                      </TableCell>
                      <TableCell>
                        {node.neo4j_id ? (
                          <Badge variant="secondary">已关联</Badge>
                        ) : (
                          <Badge variant="outline">未关联</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(node)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(node.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ) : searchKeyword ? (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">未找到相关知识点</p>
            </Card>
          ) : (
            <Card className="p-12 text-center">
              <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">输入关键词搜索知识点</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

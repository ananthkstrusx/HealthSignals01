import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookOpen, Plus, Search, Eye, ThumbsUp, Edit } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useKnowledgeBase, KBArticle } from '@/hooks/useKnowledgeBase';

const KnowledgeBasePanel: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const { articles, loading, createArticle } = useKnowledgeBase(searchQuery || undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewArticle, setViewArticle] = useState<KBArticle | null>(null);
  const [newArticle, setNewArticle] = useState({ title: '', content: '', category: 'general', is_published: false });

  const handleCreate = async () => {
    await createArticle(newArticle);
    setNewArticle({ title: '', content: '', category: 'general', is_published: false });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Knowledge Base</h2>
          <p className="text-sm text-muted-foreground">Searchable documentation and troubleshooting guides</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="bg-united-navy hover:bg-united-navy/90 text-white">
          <Plus className="h-4 w-4 mr-2" /> New Article
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search articles..."
          className="pl-10"
        />
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-8">Loading articles...</p>
      ) : articles.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No articles found. Create your first knowledge base article.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {articles.map(article => (
            <Card key={article.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewArticle(article)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-semibold text-sm line-clamp-1">{article.title}</h3>
                  <Badge variant={article.is_published ? 'default' : 'secondary'} className="text-xs shrink-0">
                    {article.is_published ? 'Published' : 'Draft'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{article.content}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{article.view_count}</span>
                  <span className="flex items-center gap-1"><ThumbsUp className="h-3 w-3" />{article.helpful_count}</span>
                  <Badge variant="outline" className="text-xs capitalize">{article.category}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Article Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Knowledge Base Article</DialogTitle>
            <DialogDescription>Write a new article for the support knowledge base.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={newArticle.title} onChange={e => setNewArticle(p => ({ ...p, title: e.target.value }))} placeholder="Article title" />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={newArticle.category} onValueChange={v => setNewArticle(p => ({ ...p, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="troubleshooting">Troubleshooting</SelectItem>
                  <SelectItem value="faq">FAQ</SelectItem>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="infrastructure">Infrastructure</SelectItem>
                  <SelectItem value="security">Security</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea value={newArticle.content} onChange={e => setNewArticle(p => ({ ...p, content: e.target.value }))} rows={8} placeholder="Write article content..." />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={!newArticle.title || !newArticle.content} className="bg-united-navy hover:bg-united-navy/90 text-white">Save Article</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Article Dialog */}
      <Dialog open={!!viewArticle} onOpenChange={() => setViewArticle(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewArticle?.title}</DialogTitle>
            <DialogDescription>
              <Badge variant="outline" className="capitalize mr-2">{viewArticle?.category}</Badge>
              {viewArticle?.is_published ? 'Published' : 'Draft'}
            </DialogDescription>
          </DialogHeader>
          <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
            {viewArticle?.content}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default KnowledgeBasePanel;

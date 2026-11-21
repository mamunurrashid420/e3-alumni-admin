import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { useConstitutionPages } from '@/hooks/useConstitutionPages';
import type { ConstitutionPage } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RichTextEditor } from '@/components/RichTextEditor';
import { getValidationErrors, handleApiError } from '@/lib/errorHandler';

const SLUG_MESSAGE = 'The slug may only contain lowercase English letters, numbers and single hyphens.';
const NO_PARENT = 'none';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255, 'Title may not be greater than 255 characters.'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(100, 'Slug may not be greater than 100 characters.')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, SLUG_MESSAGE),
  parent: z.string(),
  is_hidden: z.boolean(),
  content: z.string().max(200000, 'Content may not be greater than 200,000 characters.'),
});

type FormData = z.infer<typeof schema>;

function slugFromTitle(title: string): string {
  // Only pure ASCII titles can be turned into a slug.
  for (let i = 0; i < title.length; i++) {
    if (title.charCodeAt(i) > 127) return '';
  }
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function findPage(items: ConstitutionPage[], id: number): ConstitutionPage | undefined {
  for (const page of items) {
    if (page.id === id) return page;
    const child = page.children?.find((c) => c.id === id);
    if (child) return child;
  }
  return undefined;
}

interface FormProps {
  page: ConstitutionPage | null;
  items: ConstitutionPage[];
  presetParentId: number | null;
}

function ConstitutionPageForm({ page, items, presetParentId }: FormProps) {
  const navigate = useNavigate();
  const slugTouched = useRef(page !== null);
  const [submitting, setSubmitting] = useState(false);

  const hasChildren = (page?.children?.length ?? 0) > 0;
  const parentOptions = items.filter((p) => p.id !== page?.id);
  const initialParent = page ? page.parent_id : presetParentId;

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: page?.title ?? '',
      slug: page?.slug ?? '',
      parent: initialParent != null && parentOptions.some((p) => p.id === initialParent) ? String(initialParent) : NO_PARENT,
      is_hidden: page?.is_hidden ?? false,
      content: page?.content ?? '',
    },
  });

  const parent = watch('parent');
  const isHidden = watch('is_hidden');
  const titleField = register('title');
  const slugField = register('slug');

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    const payload = {
      title: data.title.trim(),
      slug: data.slug,
      parent_id: data.parent === NO_PARENT ? null : Number(data.parent),
      is_hidden: data.is_hidden,
      content: data.content === '' ? null : data.content,
    };
    try {
      if (page) {
        await apiClient.updateConstitutionPage(page.id, payload);
      } else {
        await apiClient.createConstitutionPage(payload);
      }
      toast.success('Saved');
      navigate('/constitution-pages');
    } catch (err) {
      const serverErrors = getValidationErrors(err);
      const fields = ['title', 'slug', 'content'] as const;
      let mapped = false;
      for (const field of fields) {
        const message = serverErrors[field]?.[0];
        if (message) {
          setError(field, { message });
          mapped = true;
        }
      }
      if (serverErrors.parent_id?.[0]) {
        setError('parent', { message: serverErrors.parent_id[0] });
        mapped = true;
      }
      if (!mapped) toast.error(handleApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              {...titleField}
              onChange={(e) => {
                titleField.onChange(e);
                if (!page && !slugTouched.current) {
                  setValue('slug', slugFromTitle(e.target.value), { shouldValidate: false });
                }
              }}
            />
            {errors.title && <p className="text-sm text-red-600">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              {...slugField}
              onChange={(e) => {
                slugTouched.current = true;
                slugField.onChange(e);
              }}
            />
            {errors.slug && <p className="text-sm text-red-600">{errors.slug.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="parent">Parent</Label>
            <Select value={parent} onValueChange={(v) => setValue('parent', v)} disabled={hasChildren}>
              <SelectTrigger id="parent">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_PARENT}>None (top-level)</SelectItem>
                {parentOptions.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasChildren && <p className="text-sm text-muted-foreground">Move or delete its subpages first</p>}
            {errors.parent && <p className="text-sm text-red-600">{errors.parent.message}</p>}
          </div>

          <div className="flex items-center gap-2">
            <input
              id="is_hidden"
              type="checkbox"
              className="h-4 w-4"
              checked={isHidden}
              onChange={(e) => setValue('is_hidden', e.target.checked)}
            />
            <Label htmlFor="is_hidden">Hidden (not shown on the public site)</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Content</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <RichTextEditor
            key={page?.id ?? 'new'}
            id="content"
            value={page?.content ?? ''}
            onChange={(html) => setValue('content', html, { shouldValidate: errors.content !== undefined })}
            enableTables
            enableLayout
            onUploadImage={(file) => apiClient.uploadConstitutionImage(file).then((r) => r.data)}
          />
          {errors.content && <p className="text-sm text-red-600">{errors.content.message}</p>}
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save'}
        </Button>
        <Button type="button" variant="outline" onClick={() => navigate('/constitution-pages')}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function ConstitutionPageEditPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { items, loading, error } = useConstitutionPages();

  const pageId = id ? Number(id) : null;
  const page = useMemo(() => (pageId != null ? findPage(items, pageId) : undefined), [items, pageId]);
  const parentParam = searchParams.get('parent');
  const presetParentId = parentParam && /^\d+$/.test(parentParam) ? Number(parentParam) : null;

  let body;
  if (loading) {
    body = <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  } else if (error) {
    body = <div className="py-8 text-center text-red-600">{error}</div>;
  } else if (pageId != null && !page) {
    body = <div className="py-8 text-center text-foreground/80">Page not found</div>;
  } else {
    body = <ConstitutionPageForm key={page?.id ?? 'new'} page={page ?? null} items={items} presetParentId={presetParentId} />;
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      <div>
        <h1 className="text-2xl xl:text-3xl font-bold">{pageId != null ? 'Edit page' : 'New page'}</h1>
        <Link to="/constitution-pages" className="mt-1 inline-block text-sm underline">
          Back to constitution pages
        </Link>
      </div>
      {body}
    </div>
  );
}

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Edit, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';

export function AdminCategoriesPage() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const queryClient = useQueryClient();

  const { data: categories = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: adminService.getAllCategories,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const createMutation = useMutation({
    mutationFn: adminService.createCategory,
    onSuccess: () => {
      setName('');
      setDescription('');
      toast.success('Category created');
      invalidate();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create category'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => adminService.updateCategory(id, payload),
    onSuccess: () => {
      setEditingId(null);
      toast.success('Category updated');
      invalidate();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update category'),
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deleteCategory,
    onSuccess: () => {
      toast.success('Category deleted');
      invalidate();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete category'),
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#111827]">Category Management</h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) createMutation.mutate({ name, description });
        }}
        className="grid gap-3 rounded-lg border border-[#E5E7EB] bg-white p-5 sm:grid-cols-3"
      >
        <Input placeholder="Category name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input
          placeholder="Short description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button type="submit" isLoading={createMutation.isPending}>
          <Plus className="h-4 w-4" /> Add Category
        </Button>
      </form>

      <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="p-4">
                  <Skeleton className="h-24 w-full" />
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={4} className="p-4">
                  <ErrorState message="Unable to load categories." onRetry={() => refetch()} />
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-4">
                  <EmptyState title="No data yet" description="Create your first category above." />
                </td>
              </tr>
            ) : (
              categories.map((cat) => {
              const isEditing = editingId === cat._id;
              return (
                <tr key={cat._id}>
                  <td className="px-4 py-3 font-medium text-[#111827]">
                    {isEditing ? (
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    ) : (
                      cat.name
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#4B5563]">
                    {isEditing ? (
                      <Input
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                      />
                    ) : (
                      cat.description || '—'
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#6B7280]">{cat.slug}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {isEditing ? (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              updateMutation.mutate({
                                id: cat._id,
                                payload: { name: editName, description: editDescription },
                              })
                            }
                          >
                            <Check className="h-4 w-4 text-[#16A34A]" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                            <X className="h-4 w-4 text-[#6B7280]" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingId(cat._id);
                              setEditName(cat.name);
                              setEditDescription(cat.description || '');
                            }}
                          >
                            <Edit className="h-4 w-4 text-[#2563EB]" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(cat._id)}
                          >
                            <Trash2 className="h-4 w-4 text-[#DC2626]" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

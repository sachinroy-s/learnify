import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export function AdminCategoriesPage() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: adminService.getAllCategories,
  });

  const createMutation = useMutation({
    mutationFn: adminService.createCategory,
    onSuccess: () => {
      setName('');
      setDescription('');
      toast.success('Category created');
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create category'),
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deleteCategory,
    onSuccess: () => {
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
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
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {categories.map((cat) => (
              <tr key={cat._id}>
                <td className="px-4 py-3 font-medium text-[#111827]">{cat.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#6B7280]">{cat.slug}</td>
                <td className="px-4 py-3 text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(cat._id)}
                  >
                    <Trash2 className="h-4 w-4 text-[#DC2626]" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

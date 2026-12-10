import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Plus, Send, Trash2, Upload } from 'lucide-react';
import { instructorService } from '@/services/instructor.service';
import { marketplaceService } from '@/services/marketplace.service';
import { mediaService } from '@/services/media.service';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';

export function CourseBuilderPage() {
  const { courseId } = useParams();
  const isNew = !courseId || courseId === 'new';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [sectionTitle, setSectionTitle] = useState('');
  const [lessonForms, setLessonForms] = useState({});
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [thumbnail, setThumbnail] = useState({ url: '', publicId: '' });
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: marketplaceService.getCategories,
  });

  const {
    data: courseData,
    isLoading: courseLoading,
    isError: courseError,
    refetch: refetchCourse,
  } = useQuery({
    queryKey: ['instructor', 'course', courseId],
    queryFn: () => instructorService.getCourseById(courseId),
    enabled: !isNew,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm();

  useEffect(() => {
    if (courseData?.course) {
      const c = courseData.course;
      reset({
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        category: c.category,
        price: c.price,
        discountPrice: c.discountPrice ?? '',
        difficulty: c.difficulty,
        language: c.language,
      });
      if (c.thumbnail?.url) setThumbnail(c.thumbnail);
    }
  }, [courseData, reset]);

  if (!isNew && courseLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (!isNew && courseError) {
    return (
      <ErrorState
        message="Unable to load course details for editing."
        onRetry={() => refetchCourse()}
      />
    );
  }

  const onSaveDetails = async (values) => {
    try {
      const { initialVideoUrl, ...courseFields } = values;
      const payload = {
        ...courseFields,
        price: Number(courseFields.price || 0),
        discountPrice: courseFields.discountPrice === '' ? null : Number(courseFields.discountPrice),
        thumbnail,
      };
      if (isNew) {
        const created = await instructorService.createCourse(payload);
        if (initialVideoUrl && initialVideoUrl.trim()) {
          const sec = await instructorService.createSection(created._id, { title: 'Course Content' });
          await instructorService.createLesson(sec._id, {
            title: created.title,
            videoUrl: initialVideoUrl.trim(),
            duration: 0,
            isPreview: true,
          });
        }
        toast.success('Course draft created!');
        navigate(`/instructor/courses/${created._id}`, { replace: true });
      } else {
        await instructorService.updateCourse(courseId, payload);
        toast.success('Course details saved');
        queryClient.invalidateQueries({ queryKey: ['instructor', 'course', courseId] });
      }
    } catch (err) {
      const firstErr = err.response?.data?.errors?.[0];
      const detail = firstErr ? `${firstErr.field}: ${firstErr.message}` : null;
      toast.error(detail || err.response?.data?.message || 'Failed to save course');
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    setCreatingCategory(true);
    try {
      const created = await instructorService.createCategory({ name: newCategoryName.trim() });
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      setValue('category', created._id);
      setNewCategoryName('');
      setShowNewCategory(false);
      toast.success(`Category "${created.name}" created and selected`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    try {
      const uploaded = await mediaService.uploadFile(file, 'thumbnail');
      setThumbnail({ url: uploaded.url, publicId: uploaded.publicId });
      toast.success('Thumbnail uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Thumbnail upload failed');
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleAddSection = async (e) => {
    e.preventDefault();
    if (!sectionTitle.trim()) return;
    try {
      await instructorService.createSection(courseId, { title: sectionTitle.trim() });
      setSectionTitle('');
      queryClient.invalidateQueries({ queryKey: ['instructor', 'course', courseId] });
      toast.success('Section added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add section');
    }
  };

  const handleMoveSection = async (index, direction) => {
    const sections = [...(courseData?.curriculum || [])];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    [sections[index], sections[targetIndex]] = [sections[targetIndex], sections[index]];
    await instructorService.reorderSections(
      courseId,
      sections.map((s) => s._id)
    );
    queryClient.invalidateQueries({ queryKey: ['instructor', 'course', courseId] });
  };

  const handleAddLesson = async (sectionId) => {
    const form = lessonForms[sectionId];
    if (!form?.title?.trim()) return;
    try {
      await instructorService.createLesson(sectionId, {
        title: form.title.trim(),
        videoUrl: form.videoUrl || '',
        duration: Number(form.duration || 0),
        notes: form.notes || '',
        isPreview: Boolean(form.isPreview),
      });
      setLessonForms((prev) => ({
        ...prev,
        [sectionId]: { title: '', videoUrl: '', duration: 0, notes: '', isPreview: false },
      }));
      queryClient.invalidateQueries({ queryKey: ['instructor', 'course', courseId] });
      toast.success('Lesson added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add lesson');
    }
  };

  const handleSubmitForReview = async () => {
    try {
      await instructorService.submitCourse(courseId);
      toast.success('Course submitted for admin review!');
      queryClient.invalidateQueries({ queryKey: ['instructor', 'course', courseId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot submit course');
    }
  };

  const curriculum = courseData?.curriculum || [];
  const course = courseData?.course;
  const isLocked = Boolean(course && !['draft', 'rejected'].includes(course.status));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#111827]">
            {isNew ? 'Create New Course' : `Course Builder: ${course?.title || ''}`}
          </h2>
          {course && (
            <Badge variant="primary" className="mt-1 capitalize">
              {course.status.replace('_', ' ')}
            </Badge>
          )}
        </div>
        {!isNew && ['draft', 'rejected'].includes(course?.status) && (
          <Button onClick={handleSubmitForReview}>
            <Send className="h-4 w-4" /> Submit for Review
          </Button>
        )}
      </div>

      {isLocked && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This course is currently <strong>{course.status}</strong> and cannot be edited or deleted unless rejected back to draft.
        </div>
      )}

      {/* Course Details Form */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-[#111827]">1. Course Details &amp; Pricing</h3>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSaveDetails)} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Title</label>
              <Input placeholder="Complete MERN Stack Bootcamp" {...register('title', { required: true })} />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Subtitle</label>
              <Input placeholder="Build production-grade full-stack applications" {...register('subtitle')} />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-sm font-medium">Category</label>
                <button
                  type="button"
                  onClick={() => setShowNewCategory((prev) => !prev)}
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  {showNewCategory ? 'Cancel' : '+ New Category'}
                </button>
              </div>
              <select
                className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-sm"
                {...register('category', { required: true })}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {showNewCategory && (
                <div className="mt-2 flex gap-2">
                  <Input
                    placeholder="New category name..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <Button type="button" size="sm" isLoading={creatingCategory} onClick={handleCreateCategory}>
                    Create
                  </Button>
                </div>
              )}
            </div>

            {isNew && (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">Course Video URL (optional)</label>
                <Input
                  placeholder="https://... (automatically creates Lesson 1 with this video)"
                  {...register('initialVideoUrl')}
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium">Difficulty</label>
              <select
                className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-sm"
                {...register('difficulty')}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="all">All Levels</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Price (INR)</label>
              <Input type="number" min="0" defaultValue={0} {...register('price')} />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Discount Price (INR, optional)</label>
              <Input type="number" min="0" {...register('discountPrice')} />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Description</label>
              <textarea
                rows={4}
                className="w-full rounded-md border border-[#E5E7EB] bg-white p-3 text-sm"
                {...register('description', { required: true })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Course Thumbnail</label>
              <div className="flex flex-wrap items-center gap-3">
                {thumbnail.url && (
                  <img src={thumbnail.url} alt="Thumbnail" className="h-16 w-28 rounded object-cover" />
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium hover:bg-[#F9FAFB]">
                  <Upload className="h-4 w-4" />
                  {uploadingThumb ? 'Uploading...' : 'Upload Image'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleThumbnailUpload} />
                </label>
                <Input
                  className="max-w-sm"
                  placeholder="Or paste an image URL (https://...)"
                  value={thumbnail.url}
                  onChange={(e) => setThumbnail({ url: e.target.value, publicId: '' })}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" isLoading={isSubmitting} disabled={isLocked}>
                {isNew ? 'Create Draft & Continue' : 'Save Details'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Curriculum Builder */}
      {!isNew && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-[#111827]">2. Curriculum Builder</h3>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleAddSection} className="flex gap-3">
              <Input
                value={sectionTitle}
                onChange={(e) => setSectionTitle(e.target.value)}
                placeholder="New section title (e.g., Getting Started)"
              />
              <Button type="submit">
                <Plus className="h-4 w-4" /> Add Section
              </Button>
            </form>

            <div className="space-y-4">
              {curriculum.map((sec, idx) => {
                const form = lessonForms[sec._id] || { title: '', videoUrl: '', duration: 0, isPreview: false };
                return (
                  <div key={sec._id} className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-[#111827]">
                        Section {idx + 1}: {sec.title}
                      </h4>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" onClick={() => handleMoveSection(idx, -1)}>
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => handleMoveSection(idx, 1)}>
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={async () => {
                            await instructorService.deleteSection(sec._id);
                            queryClient.invalidateQueries({ queryKey: ['instructor', 'course', courseId] });
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-[#DC2626]" />
                        </Button>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-2">
                      {sec.lessons?.map((les) => (
                        <li
                          key={les._id}
                          className="flex items-center justify-between rounded border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span>{les.title}</span>
                            {les.isPreview && <Badge variant="primary">Preview</Badge>}
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={async () => {
                              await instructorService.deleteLesson(les._id);
                              queryClient.invalidateQueries({ queryKey: ['instructor', 'course', courseId] });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                          </Button>
                        </li>
                      ))}
                    </ul>

                    {/* Quick Add Lesson */}
                    <div className="mt-3 grid gap-2 border-t border-[#E5E7EB] pt-3 sm:grid-cols-4">
                      <Input
                        placeholder="Lesson title"
                        value={form.title}
                        onChange={(e) =>
                          setLessonForms((p) => ({ ...p, [sec._id]: { ...form, title: e.target.value } }))
                        }
                      />
                      <Input
                        placeholder="Video URL"
                        value={form.videoUrl}
                        onChange={(e) =>
                          setLessonForms((p) => ({ ...p, [sec._id]: { ...form, videoUrl: e.target.value } }))
                        }
                      />
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          placeholder="Sec"
                          value={form.duration}
                          onChange={(e) =>
                            setLessonForms((p) => ({ ...p, [sec._id]: { ...form, duration: e.target.value } }))
                          }
                        />
                        <label className="flex items-center gap-1 text-xs whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={form.isPreview}
                            onChange={(e) =>
                              setLessonForms((p) => ({
                                ...p,
                                [sec._id]: { ...form, isPreview: e.target.checked },
                              }))
                            }
                          />
                          Preview
                        </label>
                      </div>
                      <Input
                        placeholder="Lesson notes (optional)"
                        className="sm:col-span-3"
                        value={form.notes || ''}
                        onChange={(e) =>
                          setLessonForms((p) => ({ ...p, [sec._id]: { ...form, notes: e.target.value } }))
                        }
                      />
                      <Button type="button" size="sm" onClick={() => handleAddLesson(sec._id)}>
                        <Plus className="h-4 w-4" /> Add Lesson
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { 
  Plus, 
  Edit, 
  Trash2, 
  User, 
  Calendar,
  Upload,
  X,
  Save,
  Loader2
} from 'lucide-react';

interface Instructor {
  id: number;
  first_name: string;
  last_name: string;
  specialization: string;
  photo_url: string | null;
  created_at: string;
  availability_count: number;
}

interface InstructorForm {
  firstName: string;
  lastName: string;
  specialization: string;
  photo?: FileList;
}

const Instructors: React.FC = () => {
  const { t } = useTranslation();
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState<Instructor | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<InstructorForm>();
  const photoFile = watch('photo');

  useEffect(() => {
    fetchInstructors();
  }, []);

  useEffect(() => {
    if (photoFile && photoFile[0]) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(photoFile[0]);
    } else {
      setPreviewImage(null);
    }
  }, [photoFile]);

  const fetchInstructors = async () => {
    try {
      const response = await axios.get('/api/admin/instructors');
      setInstructors(response.data);
    } catch (error) {
      console.error('Error fetching instructors:', error);
      toast.error(t('admin.instructors.fetchError'));
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: InstructorForm) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('firstName', data.firstName);
      formData.append('lastName', data.lastName);
      formData.append('specialization', data.specialization);
      if (data.photo && data.photo[0]) {
        formData.append('photo', data.photo[0]);
      }

      if (editingInstructor) {
        await axios.put(`/api/admin/instructors/${editingInstructor.id}`, formData);
        toast.success(t('admin.instructors.updateSuccess'));
      } else {
        await axios.post('/api/admin/instructors', formData);
        toast.success(t('admin.instructors.createSuccess'));
      }

      setShowModal(false);
      setEditingInstructor(null);
      reset();
      setPreviewImage(null);
      fetchInstructors();
    } catch (error: any) {
      console.error('Error saving instructor:', error);
      toast.error(error.response?.data?.error || t('admin.instructors.saveError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (instructor: Instructor) => {
    setEditingInstructor(instructor);
    reset({
      firstName: instructor.first_name,
      lastName: instructor.last_name,
      specialization: instructor.specialization || ''
    });
    setPreviewImage(instructor.photo_url ? `http://localhost:5000${instructor.photo_url}` : null);
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(t('admin.instructors.deleteConfirm'))) {
      return;
    }

    try {
      await axios.delete(`/api/admin/instructors/${id}`);
      toast.success(t('admin.instructors.deleteSuccess'));
      fetchInstructors();
    } catch (error: any) {
      console.error('Error deleting instructor:', error);
      toast.error(error.response?.data?.error || t('admin.instructors.deleteError'));
    }
  };

  const openModal = () => {
    setEditingInstructor(null);
    reset();
    setPreviewImage(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingInstructor(null);
    reset();
    setPreviewImage(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('admin.instructors.title')}</h1>
            <p className="text-gray-600">{t('admin.instructors.subtitle')}</p>
          </div>
          <button
            onClick={openModal}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            {t('admin.instructors.add')}
          </button>
        </div>
      </div>

      {/* Instructors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {instructors.map((instructor) => (
          <div key={instructor.id} className="bg-white shadow rounded-lg overflow-hidden">
            {/* Photo */}
            <div className="h-48 bg-gray-200 flex items-center justify-center">
              {instructor.photo_url ? (
                <img
                  src={`http://localhost:5000${instructor.photo_url}`}
                  alt={`${instructor.first_name} ${instructor.last_name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-16 w-16 text-gray-400" />
              )}
            </div>

            {/* Info */}
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900">
                {instructor.first_name} {instructor.last_name}
              </h3>
              {instructor.specialization && (
                <p className="text-gray-600 mt-1">{instructor.specialization}</p>
              )}
              
              <div className="flex items-center gap-2 mt-3 text-sm text-gray-500">
                <Calendar className="h-4 w-4" />
                <span>{instructor.availability_count} {t('admin.instructors.availabilitySlots')}</span>
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handleEdit(instructor)}
                  className="btn-secondary flex-1 flex items-center justify-center gap-2"
                >
                  <Edit className="h-4 w-4" />
                  {t('common.edit')}
                </button>
                <button
                  onClick={() => handleDelete(instructor.id)}
                  className="btn-danger flex items-center justify-center gap-2 px-3"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {instructors.length === 0 && (
        <div className="bg-white shadow rounded-lg p-12 text-center">
          <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('admin.instructors.noInstructors')}
          </h3>
          <p className="text-gray-600 mb-4">
            {t('admin.instructors.noInstructorsDesc')}
          </p>
          <button
            onClick={openModal}
            className="btn-primary flex items-center gap-2 mx-auto"
          >
            <Plus className="h-4 w-4" />
            {t('admin.instructors.add')}
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingInstructor ? t('admin.instructors.edit') : t('admin.instructors.add')}
              </h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Photo Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('admin.instructors.photo')}
                </label>
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                    {previewImage ? (
                      <img
                        src={previewImage}
                        alt="Preview"
                        className="h-24 w-24 object-cover rounded"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-2 text-gray-400" />
                        <p className="text-sm text-gray-500">
                          {t('admin.instructors.uploadPhoto')}
                        </p>
                      </div>
                    )}
                    <input
                      {...register('photo')}
                      type="file"
                      className="hidden"
                      accept="image/*"
                    />
                  </label>
                </div>
              </div>

              {/* First Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth.firstName')} *
                </label>
                <input
                  {...register('firstName', { required: t('auth.firstNameRequired') })}
                  type="text"
                  className="input-field"
                  placeholder={t('auth.firstNamePlaceholder')}
                />
                {errors.firstName && (
                  <p className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>
                )}
              </div>

              {/* Last Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth.lastName')} *
                </label>
                <input
                  {...register('lastName', { required: t('auth.lastNameRequired') })}
                  type="text"
                  className="input-field"
                  placeholder={t('auth.lastNamePlaceholder')}
                />
                {errors.lastName && (
                  <p className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>
                )}
              </div>

              {/* Specialization */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.instructors.specialization')}
                </label>
                <input
                  {...register('specialization')}
                  type="text"
                  className="input-field"
                  placeholder={t('admin.instructors.specializationPlaceholder')}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn-secondary flex-1"
                  disabled={submitting}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {editingInstructor ? t('common.save') : t('admin.instructors.add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Instructors;

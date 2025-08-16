import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Anchor,
  Calendar,
  X,
  Save,
  Loader2
} from 'lucide-react';

interface Boat {
  id: number;
  name: string;
  type: 'kid' | 'big';
  capacity: number;
  created_at: string;
  availability_count: number;
}

interface BoatForm {
  name: string;
  type: 'kid' | 'big';
  capacity: number;
}

const Boats: React.FC = () => {
  const { t } = useTranslation();
  const [boats, setBoats] = useState<Boat[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBoat, setEditingBoat] = useState<Boat | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<BoatForm>();

  useEffect(() => {
    fetchBoats();
  }, []);

  const fetchBoats = async () => {
    try {
      const response = await axios.get('/api/admin/boats');
      setBoats(response.data);
    } catch (error) {
      console.error('Error fetching boats:', error);
      toast.error(t('admin.boats.fetchError'));
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: BoatForm) => {
    setSubmitting(true);
    try {
      if (editingBoat) {
        await axios.put(`/api/admin/boats/${editingBoat.id}`, data);
        toast.success(t('admin.boats.updateSuccess'));
      } else {
        await axios.post('/api/admin/boats', data);
        toast.success(t('admin.boats.createSuccess'));
      }

      setShowModal(false);
      setEditingBoat(null);
      reset();
      fetchBoats();
    } catch (error: any) {
      console.error('Error saving boat:', error);
      toast.error(error.response?.data?.error || t('admin.boats.saveError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (boat: Boat) => {
    setEditingBoat(boat);
    reset({
      name: boat.name,
      type: boat.type,
      capacity: boat.capacity
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(t('admin.boats.deleteConfirm'))) {
      return;
    }

    try {
      await axios.delete(`/api/admin/boats/${id}`);
      toast.success(t('admin.boats.deleteSuccess'));
      fetchBoats();
    } catch (error: any) {
      console.error('Error deleting boat:', error);
      toast.error(error.response?.data?.error || t('admin.boats.deleteError'));
    }
  };

  const openModal = () => {
    setEditingBoat(null);
    reset();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBoat(null);
    reset();
  };

  const getBoatTypeColor = (type: string) => {
    return type === 'kid' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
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
            <h1 className="text-2xl font-bold text-gray-900">{t('admin.boats.title')}</h1>
            <p className="text-gray-600">{t('admin.boats.subtitle')}</p>
          </div>
          <button
            onClick={openModal}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            {t('admin.boats.add')}
          </button>
        </div>
      </div>

      {/* Boats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {boats.map((boat) => (
          <div key={boat.id} className="bg-white shadow rounded-lg p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Anchor className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{boat.name}</h3>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getBoatTypeColor(boat.type)}`}>
                    {t(`boat.${boat.type}`)}
                  </span>
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">{t('admin.boats.capacity')}:</span>
                <span className="font-medium">{boat.capacity} {t('admin.boats.passengers')}</span>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Calendar className="h-4 w-4" />
                <span>{boat.availability_count} {t('admin.boats.availabilitySlots')}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => handleEdit(boat)}
                className="btn-secondary flex-1 flex items-center justify-center gap-2"
              >
                <Edit className="h-4 w-4" />
                {t('common.edit')}
              </button>
              <button
                onClick={() => handleDelete(boat.id)}
                className="btn-danger flex items-center justify-center gap-2 px-3"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {boats.length === 0 && (
        <div className="bg-white shadow rounded-lg p-12 text-center">
          <Anchor className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('admin.boats.noBoats')}
          </h3>
          <p className="text-gray-600 mb-4">
            {t('admin.boats.noBoatsDesc')}
          </p>
          <button
            onClick={openModal}
            className="btn-primary flex items-center gap-2 mx-auto"
          >
            <Plus className="h-4 w-4" />
            {t('admin.boats.add')}
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingBoat ? t('admin.boats.edit') : t('admin.boats.add')}
              </h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.boats.name')} *
                </label>
                <input
                  {...register('name', { required: t('admin.boats.nameRequired') })}
                  type="text"
                  className="input-field"
                  placeholder={t('admin.boats.namePlaceholder')}
                />
                {errors.name && (
                  <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
                )}
              </div>

              {/* Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.boats.type')} *
                </label>
                <select
                  {...register('type', { required: t('admin.boats.typeRequired') })}
                  className="input-field"
                >
                  <option value="">{t('admin.boats.selectType')}</option>
                  <option value="kid">{t('boat.kid')}</option>
                  <option value="big">{t('boat.big')}</option>
                </select>
                {errors.type && (
                  <p className="text-red-500 text-sm mt-1">{errors.type.message}</p>
                )}
              </div>

              {/* Capacity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.boats.capacity')} *
                </label>
                <input
                  {...register('capacity', { 
                    required: t('admin.boats.capacityRequired'),
                    min: { value: 1, message: t('admin.boats.capacityMin') }
                  })}
                  type="number"
                  min="1"
                  className="input-field"
                  placeholder={t('admin.boats.capacityPlaceholder')}
                />
                {errors.capacity && (
                  <p className="text-red-500 text-sm mt-1">{errors.capacity.message}</p>
                )}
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
                  {editingBoat ? t('common.save') : t('admin.boats.add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Boats;

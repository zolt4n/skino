import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Euro,
  Save,
  X,
  Loader2,
  Package,
  User,
  Baby
} from 'lucide-react';

interface Pricing {
  id: number;
  name: string;
  type: 'license' | 'lesson' | 'package';
  category: 'adult' | 'kid';
  price: number;
  description: string;
  created_at: string;
}

interface PricingForm {
  name: string;
  type: 'license' | 'lesson' | 'package';
  category: 'adult' | 'kid';
  price: number;
  description: string;
}

const AdminPricing: React.FC = () => {
  const { t } = useTranslation();
  const [pricing, setPricing] = useState<Pricing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPricing, setEditingPricing] = useState<Pricing | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PricingForm>();

  useEffect(() => {
    fetchPricing();
  }, []);

  const fetchPricing = async () => {
    try {
      const response = await axios.get('/api/admin/pricing');
      setPricing(response.data);
    } catch (error) {
      console.error('Error fetching pricing:', error);
      toast.error(t('admin.pricing.fetchError'));
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: PricingForm) => {
    setSubmitting(true);
    try {
      if (editingPricing) {
        await axios.put(`/api/admin/pricing/${editingPricing.id}`, data);
        toast.success(t('admin.pricing.updateSuccess'));
      } else {
        await axios.post('/api/admin/pricing', data);
        toast.success(t('admin.pricing.createSuccess'));
      }
      
      setShowModal(false);
      setEditingPricing(null);
      reset();
      fetchPricing();
    } catch (error: any) {
      console.error('Error saving pricing:', error);
      toast.error(error.response?.data?.error || t('admin.pricing.saveError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (pricing: Pricing) => {
    setEditingPricing(pricing);
    reset({
      name: pricing.name,
      type: pricing.type,
      category: pricing.category,
      price: pricing.price,
      description: pricing.description
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(t('admin.pricing.deleteConfirm'))) {
      return;
    }

    try {
      await axios.delete(`/api/admin/pricing/${id}`);
      toast.success(t('admin.pricing.deleteSuccess'));
      fetchPricing();
    } catch (error: any) {
      console.error('Error deleting pricing:', error);
      toast.error(error.response?.data?.error || t('admin.pricing.deleteError'));
    }
  };

  const openModal = () => {
    setEditingPricing(null);
    reset({
      name: '',
      type: 'lesson',
      category: 'adult',
      price: 0,
      description: ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPricing(null);
    reset();
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'license':
        return <Euro className="h-4 w-4" />;
      case 'package':
        return <Package className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    return category === 'kid' ? <Baby className="h-4 w-4" /> : <User className="h-4 w-4" />;
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'license':
        return t('admin.pricing.types.license');
      case 'package':
        return t('admin.pricing.types.package');
      default:
        return t('admin.pricing.types.lesson');
    }
  };

  const getCategoryLabel = (category: string) => {
    return category === 'kid' ? t('admin.pricing.categories.kid') : t('admin.pricing.categories.adult');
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
            <h1 className="text-2xl font-bold text-gray-900">{t('admin.pricing.title')}</h1>
            <p className="text-gray-600">{t('admin.pricing.subtitle')}</p>
          </div>
          <button
            onClick={openModal}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            {t('admin.pricing.add')}
          </button>
        </div>
      </div>

      {/* Pricing List */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">{t('admin.pricing.currentPricing')}</h2>
        </div>
        
        <div className="divide-y divide-gray-200">
          {pricing.map((item) => (
            <div key={item.id} className="p-6 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Icons */}
                  <div className="flex items-center gap-2">
                    {getTypeIcon(item.type)}
                    {getCategoryIcon(item.category)}
                  </div>

                  {/* Details */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-medium text-gray-900">{item.name}</h3>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {getTypeLabel(item.type)}
                        </span>
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded">
                          {getCategoryLabel(item.category)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Euro className="h-4 w-4" />
                        <span className="font-medium">{item.price.toFixed(2)}</span>
                      </div>
                      {item.description && (
                        <span className="text-gray-500">{item.description}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="btn-secondary flex items-center gap-2 px-3 py-1"
                  >
                    <Edit className="h-4 w-4" />
                    {t('common.edit')}
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="btn-danger flex items-center gap-2 px-3 py-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {pricing.length === 0 && (
          <div className="p-12 text-center">
            <Euro className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('admin.pricing.noPricing')}
            </h3>
            <p className="text-gray-600 mb-4">
              {t('admin.pricing.noPricingDesc')}
            </p>
            <button
              onClick={openModal}
              className="btn-primary flex items-center gap-2 mx-auto"
            >
              <Plus className="h-4 w-4" />
              {t('admin.pricing.add')}
            </button>
          </div>
        )}
      </div>

      {/* Pricing Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingPricing ? t('admin.pricing.edit') : t('admin.pricing.add')}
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
                  {t('admin.pricing.name')} *
                </label>
                <input
                  {...register('name', { required: t('admin.pricing.nameRequired') })}
                  type="text"
                  className="input-field"
                  placeholder={t('admin.pricing.namePlaceholder')}
                />
                {errors.name && (
                  <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
                )}
              </div>

              {/* Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.pricing.type')} *
                </label>
                <select
                  {...register('type', { required: t('admin.pricing.typeRequired') })}
                  className="input-field"
                >
                  <option value="license">{t('admin.pricing.types.license')}</option>
                  <option value="lesson">{t('admin.pricing.types.lesson')}</option>
                  <option value="package">{t('admin.pricing.types.package')}</option>
                </select>
                {errors.type && (
                  <p className="text-red-500 text-sm mt-1">{errors.type.message}</p>
                )}
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.pricing.category')} *
                </label>
                <select
                  {...register('category', { required: t('admin.pricing.categoryRequired') })}
                  className="input-field"
                >
                  <option value="adult">{t('admin.pricing.categories.adult')}</option>
                  <option value="kid">{t('admin.pricing.categories.kid')}</option>
                </select>
                {errors.category && (
                  <p className="text-red-500 text-sm mt-1">{errors.category.message}</p>
                )}
              </div>

              {/* Price */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.pricing.price')} (€) *
                </label>
                <input
                  {...register('price', { 
                    required: t('admin.pricing.priceRequired'),
                    min: { value: 0, message: t('admin.pricing.priceMin') }
                  })}
                  type="number"
                  step="0.01"
                  min="0"
                  className="input-field"
                  placeholder="0.00"
                />
                {errors.price && (
                  <p className="text-red-500 text-sm mt-1">{errors.price.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.pricing.description')}
                </label>
                <textarea
                  {...register('description')}
                  rows={3}
                  className="input-field"
                  placeholder={t('admin.pricing.descriptionPlaceholder')}
                />
                {errors.description && (
                  <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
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
                  {editingPricing ? t('common.save') : t('admin.pricing.add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPricing;

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Calendar,
  Clock,
  User,
  Anchor,
  X,
  Save,
  Loader2,
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Phone,
  MapPin
} from 'lucide-react';

interface Availability {
  id: number;
  instructor_id: number;
  instructor_name: string;
  instructor_photo_url: string | null;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
  created_at: string;
}

interface Instructor {
  id: number;
  first_name: string;
  last_name: string;
  photo_url: string | null;
}

interface Boat {
  id: number;
  name: string;
  type: 'kid' | 'big';
}

interface AvailabilityForm {
  instructorId: number;
  date: string;
  startHour: string;
  startMinute: string;
  endHour: string;
  endMinute: string;
}

interface BulkAvailabilityForm {
  instructorId: number;
  startDate: string;
  endDate: string;
  startHour: string;
  startMinute: string;
  endHour: string;
  endMinute: string;
  daysOfWeek: number[];
}

interface TimeSlot {
  time: string;
  available: boolean;
  instructors: Instructor[];
}

const AdminAvailability: React.FC = () => {
  const { t } = useTranslation();
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [boats, setBoats] = useState<Boat[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editingAvailability, setEditingAvailability] = useState<Availability | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [viewMode, setViewMode] = useState<'calendar' | 'quick-view'>('quick-view');

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<AvailabilityForm>();
  const { register: registerBulk, handleSubmit: handleSubmitBulk, reset: resetBulk, watch: watchBulk, control: controlBulk, formState: { errors: errorsBulk } } = useForm<BulkAvailabilityForm>({
    defaultValues: {
      startHour: '09',
      startMinute: '00',
      endHour: '19',
      endMinute: '00',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6]
    }
  });

  const selectedInstructorId = watch('instructorId');
  const bulkInstructorId = watchBulk('instructorId');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      fetchAvailabilityForDate(selectedDate);
    }
  }, [selectedDate]);

  const fetchData = async () => {
    try {
      const [availabilityRes, instructorsRes, boatsRes] = await Promise.all([
        axios.get('/api/admin/availability'),
        axios.get('/api/admin/instructors'),
        axios.get('/api/admin/boats')
      ]);
      
      setAvailability(availabilityRes.data);
      setInstructors(instructorsRes.data);
      setBoats(boatsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailabilityForDate = async (date: string) => {
    try {
      const response = await axios.get(`/api/admin/availability?date=${date}`);
      setAvailability(prev => {
        const filtered = prev.filter(a => a.date !== date);
        return [...filtered, ...response.data];
      });
    } catch (error) {
      console.error('Error fetching availability for date:', error);
    }
  };

  // Generate 20-minute time slots from 9:00 to 19:00
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 9; hour < 19; hour++) {
      for (let minute = 0; minute < 60; minute += 20) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();

  // Get week days starting from Monday
  const getWeekDays = (date: Date) => {
    const days = [];
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    startOfWeek.setDate(diff);
    
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(startOfWeek);
      currentDate.setDate(startOfWeek.getDate() + i);
      days.push(currentDate);
    }
    return days;
  };

  const weekDays = getWeekDays(currentWeek);

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', { 
      weekday: 'short', 
      day: 'numeric', 
      month: 'short' 
    });
  };

  // Format date for API
  const formatDateForAPI = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  // Get availability for a specific date and time
  const getAvailabilityForDateTime = (date: string, time: string) => {
    return availability.filter(a => 
      a.date === date && 
      a.start_time <= time && 
      a.end_time > time &&
      a.is_available
    );
  };

  // Navigate weeks
  const prevWeek = () => {
    const newDate = new Date(currentWeek);
    newDate.setDate(currentWeek.getDate() - 7);
    setCurrentWeek(newDate);
  };

  const nextWeek = () => {
    const newDate = new Date(currentWeek);
    newDate.setDate(currentWeek.getDate() + 7);
    setCurrentWeek(newDate);
  };

  // Quick view component - super user friendly
  const renderQuickView = () => {
    return (
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-gray-900">📅 Disponibilités de la semaine</h2>
              <p className="text-gray-600">Vue rapide pour les appels clients</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={prevWeek}
                className="p-2 hover:bg-blue-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={nextWeek}
                className="p-2 hover:bg-blue-100 rounded-lg transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Quick Summary */}
        <div className="px-6 py-4 bg-gray-50 border-b">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {instructors.length}
              </div>
              <div className="text-sm text-gray-600">Instructeurs</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {availability.filter(a => a.is_available).length}
              </div>
              <div className="text-sm text-gray-600">Créneaux disponibles</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {boats.length}
              </div>
              <div className="text-sm text-gray-600">Bateaux</div>
            </div>
          </div>
        </div>

        {/* Weekly Calendar */}
        <div className="overflow-x-auto">
          <div className="min-w-max">
            {/* Time slots header */}
            <div className="grid grid-cols-8 gap-1 bg-gray-100 p-2">
              <div className="w-20 text-sm font-medium text-gray-700">Heure</div>
              {weekDays.map((day) => (
                <div key={day.toISOString()} className="w-32 text-center">
                  <div className="text-sm font-medium text-gray-700">
                    {formatDate(day)}
                  </div>
                </div>
              ))}
            </div>

            {/* Time slots */}
            {timeSlots.map((time) => (
              <div key={time} className="grid grid-cols-8 gap-1 border-b border-gray-200 hover:bg-gray-50">
                <div className="w-20 p-2 text-sm font-medium text-gray-700 bg-gray-50">
                  {time}
                </div>
                {weekDays.map((day) => {
                  const dateStr = formatDateForAPI(day);
                  const dayAvailability = getAvailabilityForDateTime(dateStr, time);
                  const isToday = formatDateForAPI(new Date()) === dateStr;
                  
                  return (
                    <div 
                      key={`${dateStr}-${time}`} 
                      className={`w-32 p-2 min-h-[60px] ${isToday ? 'bg-blue-50 border-l-4 border-blue-500' : ''}`}
                    >
                      {dayAvailability.length > 0 ? (
                        <div className="space-y-1">
                          {dayAvailability.slice(0, 2).map((slot) => (
                            <div 
                              key={slot.id}
                              className="flex items-center gap-1 p-1 bg-green-100 rounded text-xs"
                            >
                              {slot.instructor_photo_url ? (
                                <img
                                  src={`http://localhost:5000${slot.instructor_photo_url}`}
                                  alt={slot.instructor_name}
                                  className="w-4 h-4 rounded-full object-cover"
                                />
                              ) : (
                                <User className="w-3 h-3 text-gray-500" />
                              )}
                              <span className="truncate">{slot.instructor_name.split(' ')[0]}</span>
                            </div>
                          ))}
                          {dayAvailability.length > 2 && (
                            <div className="text-xs text-gray-500 text-center">
                              +{dayAvailability.length - 2} autres
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400 text-center pt-2">
                          -
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              💡 <strong>Conseil:</strong> Cliquez sur un créneau pour ajouter rapidement une disponibilité
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('calendar')}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Vue détaillée
              </button>
              <button
                onClick={openBulkModal}
                className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
              >
                Ajout en masse
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Traditional calendar view
  const renderCalendar = () => {
    const days = [];
    const startOfMonth = new Date(currentWeek.getFullYear(), currentWeek.getMonth(), 1);
    const endOfMonth = new Date(currentWeek.getFullYear(), currentWeek.getMonth() + 1, 0);
    const startDate = new Date(startOfMonth);
    startDate.setDate(startDate.getDate() - startOfMonth.getDay());

    for (let i = 0; i < 42; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);
      
      const dateStr = formatDateForAPI(currentDate);
      const dayAvailability = availability.filter(a => a.date === dateStr);
      const isCurrentMonth = currentDate.getMonth() === currentWeek.getMonth();
      const isToday = formatDateForAPI(new Date()) === dateStr;
      const isSelected = selectedDate === dateStr;

      days.push(
        <div
          key={i}
          onClick={() => setSelectedDate(dateStr)}
          className={`
            min-h-[120px] p-2 border border-gray-200 cursor-pointer transition-colors
            ${isCurrentMonth ? 'bg-white' : 'bg-gray-50'}
            ${isToday ? 'border-blue-500 bg-blue-50' : ''}
            ${isSelected ? 'border-green-500 bg-green-50' : ''}
            hover:bg-gray-50
          `}
        >
          <div className="text-sm font-medium text-gray-900 mb-1">
            {currentDate.getDate()}
          </div>
          
          <div className="space-y-1">
            {dayAvailability.slice(0, 3).map((slot) => {
              const StatusIcon = getAvailabilityStatusIcon(slot.is_available);
              return (
                <div key={slot.id} className="flex items-center gap-1 text-xs">
                  {slot.instructor_photo_url ? (
                    <img
                      src={`http://localhost:5000${slot.instructor_photo_url}`}
                      alt={slot.instructor_name}
                      className="w-3 h-3 rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-3 h-3 text-gray-400" />
                  )}
                  <span className="truncate">{slot.instructor_name.split(' ')[0]}</span>
                  <StatusIcon className={`w-3 h-3 ${getAvailabilityStatusColor(slot.is_available)}`} />
                </div>
              );
            })}
            {dayAvailability.length > 3 && (
              <div className="text-xs text-gray-500">
                +{dayAvailability.length - 3} autres
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            {currentWeek.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={prevMonth}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-7 gap-1">
          {/* Day headers */}
          {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map((day) => (
            <div key={day} className="h-8 flex items-center justify-center text-sm font-medium text-gray-500">
              {day}
            </div>
          ))}
          
          {/* Calendar days */}
          {days}
        </div>
      </div>
    );
  };

  const filteredAvailability = selectedDate 
    ? availability.filter(a => a.date === selectedDate)
    : [];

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
            <h1 className="text-2xl font-bold text-gray-900">{t('admin.availability.title')}</h1>
            <p className="text-gray-600">{t('admin.availability.subtitle')}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setViewMode(viewMode === 'quick-view' ? 'calendar' : 'quick-view')}
              className="btn-secondary flex items-center gap-2"
            >
              {viewMode === 'quick-view' ? <Calendar className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              {viewMode === 'quick-view' ? 'Vue détaillée' : 'Vue rapide'}
            </button>
            <button
              onClick={openBulkModal}
              className="btn-secondary flex items-center gap-2"
            >
              <Calendar className="h-4 w-4" />
              {t('admin.availability.bulkAdd')}
            </button>
            <button
              onClick={openModal}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              {t('admin.availability.add')}
            </button>
          </div>
        </div>
      </div>

      {/* Main View */}
      {viewMode === 'quick-view' ? renderQuickView() : renderCalendar()}

      {/* Selected Date Availability */}
      {selectedDate && viewMode === 'calendar' && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              {t('admin.availability.availabilityFor')} {new Date(selectedDate).toLocaleDateString('fr-FR')}
            </h2>
          </div>
          
          <div className="divide-y divide-gray-200">
            {filteredAvailability.map((slot) => {
              const StatusIcon = getAvailabilityStatusIcon(slot.is_available);
              return (
                <div key={slot.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {/* Instructor Photo */}
                      <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                        {slot.instructor_photo_url ? (
                          <img
                            src={`http://localhost:5000${slot.instructor_photo_url}`}
                            alt={slot.instructor_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="h-6 w-6 text-gray-400" />
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-medium text-gray-900">{slot.instructor_name}</h3>
                          <StatusIcon className={`h-4 w-4 ${getAvailabilityStatusColor(slot.is_available)}`} />
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>{slot.start_time} - {slot.end_time}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(slot)}
                        className="btn-secondary flex items-center gap-2 px-3 py-1"
                      >
                        <Edit className="h-4 w-4" />
                        {t('common.edit')}
                      </button>
                      <button
                        onClick={() => handleDelete(slot.id)}
                        className="btn-danger flex items-center gap-2 px-3 py-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Empty State for Selected Date */}
          {filteredAvailability.length === 0 && (
            <div className="p-12 text-center">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t('admin.availability.noAvailabilityForDate')}
              </h3>
              <p className="text-gray-600 mb-4">
                {t('admin.availability.noAvailabilityForDateDesc')}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={openBulkModal}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  {t('admin.availability.bulkAdd')}
                </button>
                <button
                  onClick={openModal}
                  className="btn-primary flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  {t('admin.availability.add')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Single Availability Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingAvailability ? t('admin.availability.edit') : t('admin.availability.add')}
              </h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Instructor */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.availability.instructor')} *
                </label>
                <select
                  {...register('instructorId', { required: t('admin.availability.instructorRequired') })}
                  className="input-field"
                >
                  <option value="">{t('admin.availability.selectInstructor')}</option>
                  {instructors.map((instructor) => (
                    <option key={instructor.id} value={instructor.id}>
                      {instructor.first_name} {instructor.last_name}
                    </option>
                  ))}
                </select>
                {errors.instructorId && (
                  <p className="text-red-500 text-sm mt-1">{errors.instructorId.message}</p>
                )}
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.availability.date')} *
                </label>
                <input
                  type="date"
                  {...register('date', { required: t('admin.availability.dateRequired') })}
                  className="input-field"
                />
                {errors.date && (
                  <p className="text-red-500 text-sm mt-1">{errors.date.message}</p>
                )}
              </div>

              {/* Time Range */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.availability.startTime')} *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      {...register('startHour', { required: t('admin.availability.startTimeRequired') })}
                      className="input-field"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i.toString().padStart(2, '0')}>
                          {i.toString().padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                    <select
                      {...register('startMinute', { required: t('admin.availability.startTimeRequired') })}
                      className="input-field"
                    >
                      <option value="00">00</option>
                      <option value="20">20</option>
                      <option value="40">40</option>
                    </select>
                  </div>
                  {(errors.startHour || errors.startMinute) && (
                    <p className="text-red-500 text-sm mt-1">{t('admin.availability.startTimeRequired')}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.availability.endTime')} *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      {...register('endHour', { required: t('admin.availability.endTimeRequired') })}
                      className="input-field"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i.toString().padStart(2, '0')}>
                          {i.toString().padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                    <select
                      {...register('endMinute', { required: t('admin.availability.endTimeRequired') })}
                      className="input-field"
                    >
                      <option value="00">00</option>
                      <option value="20">20</option>
                      <option value="40">40</option>
                    </select>
                  </div>
                  {(errors.endHour || errors.endMinute) && (
                    <p className="text-red-500 text-sm mt-1">{t('admin.availability.endTimeRequired')}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn-secondary"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex items-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {editingAvailability ? t('common.save') : t('admin.availability.add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Availability Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {t('admin.availability.bulkAdd')}
              </h2>
              <button
                onClick={closeBulkModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitBulk(onSubmitBulk)} className="space-y-4">
              {/* Instructor */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.availability.instructor')} *
                </label>
                <select
                  {...registerBulk('instructorId', { required: t('admin.availability.instructorRequired') })}
                  className="input-field"
                >
                  <option value="">{t('admin.availability.selectInstructor')}</option>
                  {instructors.map((instructor) => (
                    <option key={instructor.id} value={instructor.id}>
                      {instructor.first_name} {instructor.last_name}
                    </option>
                  ))}
                </select>
                {errorsBulk.instructorId && (
                  <p className="text-red-500 text-sm mt-1">{errorsBulk.instructorId.message}</p>
                )}
              </div>

              {/* Date Range */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.availability.startDate')} *
                  </label>
                  <input
                    type="date"
                    {...registerBulk('startDate', { required: t('admin.availability.startDateRequired') })}
                    className="input-field"
                  />
                  {errorsBulk.startDate && (
                    <p className="text-red-500 text-sm mt-1">{errorsBulk.startDate.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.availability.endDate')} *
                  </label>
                  <input
                    type="date"
                    {...registerBulk('endDate', { required: t('admin.availability.endDateRequired') })}
                    className="input-field"
                  />
                  {errorsBulk.endDate && (
                    <p className="text-red-500 text-sm mt-1">{errorsBulk.endDate.message}</p>
                  )}
                </div>
              </div>

              {/* Time Range */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.availability.startTime')} *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      {...registerBulk('startHour', { required: t('admin.availability.startTimeRequired') })}
                      className="input-field"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i.toString().padStart(2, '0')}>
                          {i.toString().padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                    <select
                      {...registerBulk('startMinute', { required: t('admin.availability.startTimeRequired') })}
                      className="input-field"
                    >
                      <option value="00">00</option>
                      <option value="20">20</option>
                      <option value="40">40</option>
                    </select>
                  </div>
                  {(errorsBulk.startHour || errorsBulk.startMinute) && (
                    <p className="text-red-500 text-sm mt-1">{t('admin.availability.startTimeRequired')}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.availability.endTime')} *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      {...registerBulk('endHour', { required: t('admin.availability.endTimeRequired') })}
                      className="input-field"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i.toString().padStart(2, '0')}>
                          {i.toString().padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                    <select
                      {...registerBulk('endMinute', { required: t('admin.availability.endTimeRequired') })}
                      className="input-field"
                    >
                      <option value="00">00</option>
                      <option value="20">20</option>
                      <option value="20">40</option>
                    </select>
                  </div>
                  {(errorsBulk.endHour || errorsBulk.endMinute) && (
                    <p className="text-red-500 text-sm mt-1">{t('admin.availability.endTimeRequired')}</p>
                  )}
                </div>
              </div>

              {/* Days of Week */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('admin.availability.daysOfWeek')} *
                </label>
                <div className="grid grid-cols-7 gap-2">
                  {[
                    { value: 0, label: t('admin.availability.sunday') },
                    { value: 1, label: t('admin.availability.monday') },
                    { value: 2, label: t('admin.availability.tuesday') },
                    { value: 3, label: t('admin.availability.wednesday') },
                    { value: 4, label: t('admin.availability.thursday') },
                    { value: 5, label: t('admin.availability.friday') },
                    { value: 6, label: t('admin.availability.saturday') }
                  ].map((day) => (
                    <Controller
                      key={day.value}
                      name="daysOfWeek"
                      control={controlBulk}
                      render={({ field }) => (
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={field.value?.includes(day.value) || false}
                            onChange={(e) => {
                              const newValue = e.target.checked
                                ? [...(field.value || []), day.value]
                                : (field.value || []).filter((v: number) => v !== day.value);
                              field.onChange(newValue);
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">{day.label}</span>
                        </label>
                      )}
                    />
                  ))}
                </div>
                {errorsBulk.daysOfWeek && (
                  <p className="text-red-500 text-sm mt-1">{errorsBulk.daysOfWeek.message}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeBulkModal}
                  className="btn-secondary"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex items-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {t('admin.availability.bulkAdd')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  // Helper functions
  function getAvailabilityStatusIcon(isAvailable: boolean) {
    return isAvailable ? CheckCircle : AlertTriangle;
  }

  function getAvailabilityStatusColor(isAvailable: boolean) {
    return isAvailable ? 'text-green-500' : 'text-yellow-500';
  }

  function openModal() {
    setShowModal(true);
    reset();
  }

  function closeModal() {
    setShowModal(false);
    setEditingAvailability(null);
    reset();
  }

  function openBulkModal() {
    setShowBulkModal(true);
    resetBulk();
  }

  function closeBulkModal() {
    setShowBulkModal(false);
    resetBulk();
  }

  function handleEdit(availability: Availability) {
    setEditingAvailability(availability);
    reset({
      instructorId: availability.instructor_id,
      date: availability.date,
      startHour: availability.start_time.split(':')[0],
      startMinute: availability.start_time.split(':')[1],
      endHour: availability.end_time.split(':')[0],
      endMinute: availability.end_time.split(':')[1]
    });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm(t('admin.availability.confirmDelete'))) return;

    try {
      await axios.delete(`/api/admin/availability/${id}`);
      toast.success(t('admin.availability.deleted'));
      fetchData();
    } catch (error) {
      console.error('Error deleting availability:', error);
      toast.error(t('common.error'));
    }
  }

  async function onSubmit(data: AvailabilityForm) {
    setSubmitting(true);
    try {
      const startTime = `${data.startHour}:${data.startMinute}`;
      const endTime = `${data.endHour}:${data.endMinute}`;

      if (editingAvailability) {
        await axios.put(`/api/admin/availability/${editingAvailability.id}`, {
          instructorId: data.instructorId,
          date: data.date,
          startTime,
          endTime
        });
        toast.success(t('admin.availability.updated'));
      } else {
        await axios.post('/api/admin/availability', {
          instructorId: data.instructorId,
          date: data.date,
          startTime,
          endTime
        });
        toast.success(t('admin.availability.added'));
      }

      closeModal();
      fetchData();
    } catch (error: any) {
      console.error('Error submitting availability:', error);
      if (error.response?.data?.error) {
        toast.error(error.response.data.error);
      } else {
        toast.error(t('common.error'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmitBulk(data: BulkAvailabilityForm) {
    setSubmitting(true);
    try {
      const startTime = `${data.startHour}:${data.startMinute}`;
      const endTime = `${data.endHour}:${data.endMinute}`;

      await axios.post('/api/admin/availability/bulk', {
        instructorId: data.instructorId,
        startDate: data.startDate,
        endDate: data.endDate,
        startTime,
        endTime,
        daysOfWeek: data.daysOfWeek
      });

      toast.success(t('admin.availability.bulkAdded'));
      closeBulkModal();
      fetchData();
    } catch (error: any) {
      console.error('Error submitting bulk availability:', error);
      if (error.response?.data?.error) {
        toast.error(error.response.data.error);
      } else {
        toast.error(t('common.error'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function prevMonth() {
    const newDate = new Date(currentWeek);
    newDate.setMonth(currentWeek.getMonth() - 1);
    setCurrentWeek(newDate);
  }

  function nextMonth() {
    const newDate = new Date(currentWeek);
    newDate.setMonth(currentWeek.getMonth() + 1);
    setCurrentWeek(newDate);
  }
};

export default AdminAvailability;

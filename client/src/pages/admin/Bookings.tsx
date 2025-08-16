import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Calendar, Clock, User, Baby, Users, Euro, Package, Edit, Trash2,
  Loader2, X, CheckCircle, AlertTriangle, Search, Filter, Eye, Plus,
  ChevronLeft, ChevronRight, Phone, MapPin
} from 'lucide-react';
import { format } from 'date-fns';
import { fr, enUS } from 'date-fns/locale';

interface Booking {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  instructor_id: number;
  instructor_name: string;
  instructor_photo_url?: string;
  availability_id: number;
  date: string;
  start_time: string;
  end_time: string;
  boat_type: string;
  boat_name: string;
  family_member_id?: number;
  family_member_name?: string;
  family_member_type?: string;
  status: 'confirmed' | 'cancelled' | 'completed';
  created_at: string;
  updated_at: string;
}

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

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

interface FamilyMember {
  id: number;
  name: string;
  type: 'child' | 'partner';
  user_id: number;
}

interface BookingForm {
  status: string;
  notes?: string;
}

interface CreateBookingForm {
  userId: number;
  instructorId: number;
  availabilityId: number;
  boatType: string;
  lessonType: string;
  price: number;
  familyMemberId?: number;
  notes?: string;
}

interface BookingFilters {
  status: string;
  dateFrom: string;
  dateTo: string;
  instructorId: string;
  boatType: string;
  search: string;
}

const AdminBookings: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [viewMode, setViewMode] = useState<'list' | 'quick-book'>('quick-book');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<{date: string, time: string, availability: Availability} | null>(null);

  const { register, handleSubmit, control, reset, setValue, formState: { errors, isSubmitting } } = useForm<BookingForm>();
  const { register: registerFilters, watch: watchFilters, reset: resetFilters } = useForm<BookingFilters>();
  const { register: registerCreate, handleSubmit: handleSubmitCreate, reset: resetCreate, watch: watchCreate, formState: { errors: errorsCreate, isSubmitting: isSubmittingCreate } } = useForm<CreateBookingForm>();

  const filters = watchFilters();
  const selectedUserId = watchCreate('userId');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      fetchFamilyMembers(selectedUserId);
    }
  }, [selectedUserId]);

  useEffect(() => {
    applyFilters();
  }, [bookings, filters]);

  const fetchData = async () => {
    try {
      const [bookingsRes, availabilityRes, instructorsRes, usersRes] = await Promise.all([
        axios.get('/api/admin/bookings'),
        axios.get('/api/admin/availability'),
        axios.get('/api/admin/instructors'),
        axios.get('/api/admin/users')
      ]);
      
      setBookings(bookingsRes.data);
      setAvailability(availabilityRes.data);
      setInstructors(instructorsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchFamilyMembers = async (userId: number) => {
    try {
      const response = await axios.get(`/api/admin/users/${userId}/family-members`);
      setFamilyMembers(response.data);
    } catch (error) {
      console.error('Error fetching family members:', error);
      setFamilyMembers([]);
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

  // Quick booking view - super user friendly for phone calls
  const renderQuickBookView = () => {
    return (
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-green-50 to-blue-50">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-gray-900">📞 Réservation téléphonique</h2>
              <p className="text-gray-600">Vue rapide pour les réservations par téléphone</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={prevWeek}
                className="p-2 hover:bg-green-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={nextWeek}
                className="p-2 hover:bg-green-100 rounded-lg transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Quick Summary */}
        <div className="px-6 py-4 bg-gray-50 border-b">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {users.length}
              </div>
              <div className="text-sm text-gray-600">Clients</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {availability.filter(a => a.is_available).length}
              </div>
              <div className="text-sm text-gray-600">Créneaux libres</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {instructors.length}
              </div>
              <div className="text-sm text-gray-600">Instructeurs</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {bookings.length}
              </div>
              <div className="text-sm text-gray-600">Réservations</div>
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
                  const hasBookings = bookings.some(b => 
                    b.date === dateStr && 
                    b.start_time <= time && 
                    b.end_time > time
                  );
                  
                  return (
                    <div 
                      key={`${dateStr}-${time}`} 
                      className={`w-32 p-2 min-h-[60px] cursor-pointer transition-colors ${
                        isToday ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                      } ${
                        hasBookings ? 'bg-red-50 border-l-4 border-red-500' : ''
                      }`}
                      onClick={() => {
                        if (dayAvailability.length > 0 && !hasBookings) {
                          setSelectedTimeSlot({
                            date: dateStr,
                            time: time,
                            availability: dayAvailability[0]
                          });
                          setShowCreateModal(true);
                        }
                      }}
                    >
                      {hasBookings ? (
                        <div className="text-xs text-red-600 text-center pt-2">
                          <div className="font-medium">Réservé</div>
                          <div className="text-xs text-gray-500">
                            {bookings.find(b => 
                              b.date === dateStr && 
                              b.start_time <= time && 
                              b.end_time > time
                            )?.user_name?.split(' ')[0] || ''}
                          </div>
                        </div>
                      ) : dayAvailability.length > 0 ? (
                        <div className="space-y-1">
                          {dayAvailability.slice(0, 2).map((slot) => (
                            <div 
                              key={slot.id}
                              className="flex items-center gap-1 p-1 bg-green-100 rounded text-xs hover:bg-green-200"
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
              💡 <strong>Conseil:</strong> Cliquez sur un créneau vert pour réserver rapidement
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('list')}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Liste des réservations
              </button>
              <button
                onClick={() => {
                  setShowCreateModal(true);
                  setSelectedTimeSlot(null);
                }}
                className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
              >
                Nouvelle réservation
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const applyFilters = () => {
    let filtered = [...bookings];

    if (filters.status) {
      filtered = filtered.filter(booking => booking.status === filters.status);
    }

    if (filters.dateFrom) {
      filtered = filtered.filter(booking => booking.date >= filters.dateFrom);
    }

    if (filters.dateTo) {
      filtered = filtered.filter(booking => booking.date <= filters.dateTo);
    }

    if (filters.instructorId) {
      filtered = filtered.filter(booking => booking.instructor_id === parseInt(filters.instructorId));
    }

    if (filters.boatType) {
      filtered = filtered.filter(booking => booking.boat_type === filters.boatType);
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(booking =>
        booking.user_name.toLowerCase().includes(searchLower) ||
        booking.user_email.toLowerCase().includes(searchLower) ||
        booking.instructor_name.toLowerCase().includes(searchLower)
      );
    }

    setFilteredBookings(filtered);
  };

  const handleEdit = (booking: Booking) => {
    setEditingBooking(booking);
    reset({
      status: booking.status,
      notes: ''
    });
    setShowEditModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t('admin.bookings.confirmDelete'))) return;

    try {
      await axios.delete(`/api/admin/bookings/${id}`);
      toast.success(t('admin.bookings.deleted'));
      fetchData();
    } catch (error) {
      console.error('Error deleting booking:', error);
      toast.error(t('common.error'));
    }
  };

  const onSubmitEdit = async (data: BookingForm) => {
    if (!editingBooking) return;

    try {
      await axios.put(`/api/admin/bookings/${editingBooking.id}`, data);
      toast.success(t('admin.bookings.updated'));
      setShowEditModal(false);
      setEditingBooking(null);
      fetchData();
    } catch (error) {
      console.error('Error updating booking:', error);
      toast.error(t('common.error'));
    }
  };

  const openCreateModal = () => {
    setShowCreateModal(true);
    setSelectedTimeSlot(null);
    resetCreate();
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setSelectedTimeSlot(null);
    resetCreate();
  };

  const onCreateBooking = async (data: CreateBookingForm) => {
    try {
      await axios.post('/api/admin/bookings', data);
      toast.success(t('admin.bookings.created'));
      closeCreateModal();
      fetchData();
    } catch (error: any) {
      console.error('Error creating booking:', error);
      if (error.response?.data?.error) {
        toast.error(error.response.data.error);
      } else {
        toast.error(t('admin.bookings.errorCreating'));
      }
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/admin/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchInstructors = async () => {
    try {
      const response = await axios.get('/api/admin/instructors');
      setInstructors(response.data);
    } catch (error) {
      console.error('Error fetching instructors:', error);
    }
  };

  const fetchAvailability = async () => {
    try {
      const response = await axios.get('/api/admin/availability');
      setAvailability(response.data);
    } catch (error) {
      console.error('Error fetching availability:', error);
    }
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
            <h1 className="text-2xl font-bold text-gray-900">{t('admin.bookings.title')}</h1>
            <p className="text-gray-600">{t('admin.bookings.subtitle')}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setViewMode(viewMode === 'quick-book' ? 'list' : 'quick-book')}
              className="btn-secondary flex items-center gap-2"
            >
              {viewMode === 'quick-book' ? <Calendar className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
              {viewMode === 'quick-book' ? 'Liste des réservations' : 'Réservation téléphonique'}
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              {t('admin.bookings.filters')}
            </button>
            <button
              onClick={openCreateModal}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              {t('admin.bookings.addBooking')}
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="bg-white shadow rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin.bookings.status')}
              </label>
              <select {...registerFilters('status')} className="input-field">
                <option value="">{t('admin.bookings.allStatuses')}</option>
                <option value="confirmed">{t('admin.bookings.status.confirmed')}</option>
                <option value="cancelled">{t('admin.bookings.status.cancelled')}</option>
                <option value="completed">{t('admin.bookings.status.completed')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin.bookings.dateFrom')}
              </label>
              <input type="date" {...registerFilters('dateFrom')} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin.bookings.dateTo')}
              </label>
              <input type="date" {...registerFilters('dateTo')} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin.bookings.instructor')}
              </label>
              <select {...registerFilters('instructorId')} className="input-field">
                <option value="">{t('admin.bookings.allInstructors')}</option>
                {instructors.map((instructor) => (
                  <option key={instructor.id} value={instructor.id}>
                    {instructor.first_name} {instructor.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin.bookings.boatType')}
              </label>
              <select {...registerFilters('boatType')} className="input-field">
                <option value="">{t('admin.bookings.allBoats')}</option>
                <option value="kid">{t('admin.bookings.boatType.kid')}</option>
                <option value="big">{t('admin.bookings.boatType.big')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin.bookings.search')}
              </label>
              <input type="text" {...registerFilters('search')} className="input-field" placeholder={t('admin.bookings.searchPlaceholder')} />
            </div>
          </div>
        </div>
      )}

      {/* Main View */}
      {viewMode === 'quick-book' ? renderQuickBookView() : (
        /* Traditional List View */
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('admin.bookings.client')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('admin.bookings.instructor')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('admin.bookings.date')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('admin.bookings.time')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('admin.bookings.boat')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('admin.bookings.status')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <User className="h-6 w-6 text-gray-400" />
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {booking.user_name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {booking.user_email}
                          </div>
                          {booking.family_member_name && (
                            <div className="text-xs text-blue-600">
                              {booking.family_member_name} ({booking.family_member_type})
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          {booking.instructor_photo_url ? (
                            <img
                              className="h-8 w-8 rounded-full object-cover"
                              src={`http://localhost:5000${booking.instructor_photo_url}`}
                              alt={booking.instructor_name}
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                              <User className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {booking.instructor_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(booking.date), 'dd/MM/yyyy', { locale: i18n.language === 'fr' ? fr : enUS })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {booking.start_time} - {booking.end_time}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        booking.boat_type === 'kid' 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {booking.boat_name}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        booking.status === 'confirmed' 
                          ? 'bg-green-100 text-green-800'
                          : booking.status === 'cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {t(`admin.bookings.status.${booking.status}`)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(booking)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(booking.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Booking Modal */}
      {showEditModal && editingBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {t('admin.bookings.editBooking')}
              </h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmitEdit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.bookings.status')}
                </label>
                <select
                  {...register('status', { required: t('admin.bookings.statusRequired') })}
                  className="input-field"
                >
                  <option value="confirmed">{t('admin.bookings.status.confirmed')}</option>
                  <option value="cancelled">{t('admin.bookings.status.cancelled')}</option>
                  <option value="completed">{t('admin.bookings.status.completed')}</option>
                </select>
                {errors.status && (
                  <p className="text-red-500 text-sm mt-1">{errors.status.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.bookings.notes')}
                </label>
                <textarea
                  {...register('notes')}
                  rows={3}
                  className="input-field"
                  placeholder={t('admin.bookings.notesPlaceholder')}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn-secondary"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Edit className="h-4 w-4" />
                  )}
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Booking Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {selectedTimeSlot ? 'Réservation rapide' : t('admin.bookings.createBooking')}
              </h2>
              <button
                onClick={closeCreateModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {selectedTimeSlot && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="text-sm text-green-800">
                  <strong>Créneau sélectionné:</strong> {selectedTimeSlot.date} à {selectedTimeSlot.time}
                  <br />
                  <strong>Instructeur:</strong> {selectedTimeSlot.availability.instructor_name}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitCreate(onCreateBooking)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.bookings.user')} *
                  </label>
                  <select
                    {...registerCreate('userId', { required: t('admin.bookings.userRequired') })}
                    className="input-field"
                  >
                    <option value="">{t('admin.bookings.selectUser')}</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.first_name} {user.last_name} ({user.email})
                      </option>
                    ))}
                  </select>
                  {errorsCreate.userId && (
                    <p className="text-red-500 text-sm mt-1">{errorsCreate.userId.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.bookings.instructor')} *
                  </label>
                  <select
                    {...registerCreate('instructorId', { required: t('admin.bookings.instructorRequired') })}
                    className="input-field"
                  >
                    <option value="">{t('admin.bookings.selectInstructor')}</option>
                    {instructors.map((instructor) => (
                      <option key={instructor.id} value={instructor.id}>
                        {instructor.first_name} {instructor.last_name}
                      </option>
                    ))}
                  </select>
                  {errorsCreate.instructorId && (
                    <p className="text-red-500 text-sm mt-1">{errorsCreate.instructorId.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.bookings.availability')} *
                  </label>
                  <select
                    {...registerCreate('availabilityId', { required: t('admin.bookings.availabilityRequired') })}
                    className="input-field"
                  >
                    <option value="">{t('admin.bookings.selectAvailability')}</option>
                    {availability
                      .filter(a => a.is_available)
                      .map((slot) => (
                        <option key={slot.id} value={slot.id}>
                          {slot.date} {slot.start_time}-{slot.end_time} - {slot.instructor_name}
                        </option>
                      ))}
                  </select>
                  {errorsCreate.availabilityId && (
                    <p className="text-red-500 text-sm mt-1">{errorsCreate.availabilityId.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.bookings.boatType')} *
                  </label>
                  <select
                    {...registerCreate('boatType', { required: t('admin.bookings.boatTypeRequired') })}
                    className="input-field"
                  >
                    <option value="">{t('admin.bookings.selectBoatType')}</option>
                    <option value="kid">{t('admin.bookings.boatType.kid')}</option>
                    <option value="big">{t('admin.bookings.boatType.big')}</option>
                  </select>
                  {errorsCreate.boatType && (
                    <p className="text-red-500 text-sm mt-1">{errorsCreate.boatType.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.bookings.lessonType')} *
                  </label>
                  <select
                    {...registerCreate('lessonType', { required: t('admin.bookings.lessonTypeRequired') })}
                    className="input-field"
                  >
                    <option value="">{t('admin.bookings.selectLessonType')}</option>
                    <option value="single">{t('admin.bookings.lessonType.single')}</option>
                    <option value="package">{t('admin.bookings.lessonType.package')}</option>
                  </select>
                  {errorsCreate.lessonType && (
                    <p className="text-red-500 text-sm mt-1">{errorsCreate.lessonType.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.bookings.price')} *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...registerCreate('price', { 
                      required: t('admin.bookings.priceRequired'),
                      min: 0
                    })}
                    className="input-field"
                    placeholder="40.00"
                  />
                  {errorsCreate.price && (
                    <p className="text-red-500 text-sm mt-1">{errorsCreate.price.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.bookings.familyMember')}
                </label>
                <select
                  {...registerCreate('familyMemberId')}
                  className="input-field"
                >
                  <option value="">{t('admin.bookings.selectFamilyMember')}</option>
                  {familyMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.bookings.notes')}
                </label>
                <textarea
                  {...registerCreate('notes')}
                  rows={3}
                  className="input-field"
                  placeholder={t('admin.bookings.notesPlaceholder')}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="btn-secondary"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCreate}
                  className="btn-primary flex items-center gap-2"
                >
                  {isSubmittingCreate ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {t('admin.bookings.createBooking')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBookings;

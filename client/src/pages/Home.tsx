import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, Users, Package, User } from 'lucide-react';

const Home: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {t('home.welcome')}, {user?.firstName}!
        </h1>
        <p className="text-gray-600">
          {t('home.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Calendar className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">
                {t('home.bookLesson')}
              </h3>
              <p className="text-sm text-gray-500">
                {t('home.bookLessonDesc')}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Users className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">
                {t('home.manageFamily')}
              </h3>
              <p className="text-sm text-gray-500">
                {t('home.manageFamilyDesc')}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Package className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">
                {t('home.buyPackages')}
              </h3>
              <p className="text-sm text-gray-500">
                {t('home.buyPackagesDesc')}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <User className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">
                {t('home.viewProfile')}
              </h3>
              <p className="text-sm text-gray-500">
                {t('home.viewProfileDesc')}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          {t('home.pricing')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('home.adultLesson')}
            </h3>
            <p className="text-3xl font-bold text-primary-600">€40</p>
            <p className="text-sm text-gray-500 mt-1">
              {t('home.adultLessonDesc')}
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('home.childLesson')}
            </h3>
            <p className="text-3xl font-bold text-primary-600">€20</p>
            <p className="text-sm text-gray-500 mt-1">
              {t('home.childLessonDesc')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;

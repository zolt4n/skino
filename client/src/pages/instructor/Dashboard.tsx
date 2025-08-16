import React from 'react';
import { useTranslation } from 'react-i18next';

const InstructorDashboard: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {t('instructor.dashboard.title')}
        </h1>
        <p className="text-gray-600">
          {t('instructor.dashboard.subtitle')}
        </p>
      </div>
      
      <div className="bg-white shadow rounded-lg p-6">
        <p className="text-gray-500 text-center py-8">
          {t('common.comingSoon')}
        </p>
      </div>
    </div>
  );
};

export default InstructorDashboard;

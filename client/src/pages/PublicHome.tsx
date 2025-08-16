import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar, 
  Package, 
  Phone, 
  MapPin, 
  Clock, 
  Users, 
  Star,
  ArrowRight,
  CheckCircle
} from 'lucide-react';

const PublicHome: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              {t('public.hero.title')}
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100">
              {t('public.hero.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {!user ? (
                <>
                  <Link
                    to="/register"
                    className="btn-primary bg-white text-blue-600 hover:bg-gray-100"
                  >
                    {t('public.hero.getStarted')}
                  </Link>
                  <button
                    onClick={() => scrollToSection('pricing')}
                    className="btn-secondary border-white text-white hover:bg-white hover:text-blue-600"
                  >
                    {t('public.hero.viewPricing')}
                  </button>
                </>
              ) : (
                <Link
                  to="/dashboard"
                  className="btn-primary bg-white text-blue-600 hover:bg-gray-100"
                >
                  {t('public.hero.goToDashboard')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('public.features.title')}
          </h2>
          <p className="text-xl text-gray-600">
            {t('public.features.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="bg-blue-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {t('public.features.booking.title')}
            </h3>
            <p className="text-gray-600">
              {t('public.features.booking.description')}
            </p>
          </div>

          <div className="text-center">
            <div className="bg-blue-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {t('public.features.family.title')}
            </h3>
            <p className="text-gray-600">
              {t('public.features.family.description')}
            </p>
          </div>

          <div className="text-center">
            <div className="bg-blue-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <Package className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {t('public.features.packages.title')}
            </h3>
            <p className="text-gray-600">
              {t('public.features.packages.description')}
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              {t('public.pricing.title')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('public.pricing.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Adult Lesson */}
            <div className="bg-white rounded-lg shadow-lg p-8">
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {t('public.pricing.adult.title')}
                </h3>
                <div className="text-4xl font-bold text-blue-600 mb-4">
                  €40
                </div>
                <p className="text-gray-600 mb-6">
                  {t('public.pricing.adult.description')}
                </p>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.adult.feature1')}
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.adult.feature2')}
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.adult.feature3')}
                  </li>
                </ul>
                {!user ? (
                  <Link
                    to="/register"
                    className="btn-primary w-full"
                  >
                    {t('public.pricing.bookNow')}
                  </Link>
                ) : (
                  <Link
                    to="/dashboard"
                    className="btn-primary w-full"
                  >
                    {t('public.pricing.bookNow')}
                  </Link>
                )}
              </div>
            </div>

            {/* Child Lesson */}
            <div className="bg-white rounded-lg shadow-lg p-8 border-2 border-blue-500">
              <div className="text-center">
                <div className="bg-blue-500 text-white text-sm font-semibold px-3 py-1 rounded-full inline-block mb-4">
                  {t('public.pricing.popular')}
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {t('public.pricing.child.title')}
                </h3>
                <div className="text-4xl font-bold text-blue-600 mb-4">
                  €20
                </div>
                <p className="text-gray-600 mb-6">
                  {t('public.pricing.child.description')}
                </p>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.child.feature1')}
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.child.feature2')}
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.child.feature3')}
                  </li>
                </ul>
                {!user ? (
                  <Link
                    to="/register"
                    className="btn-primary w-full"
                  >
                    {t('public.pricing.bookNow')}
                  </Link>
                ) : (
                  <Link
                    to="/dashboard"
                    className="btn-primary w-full"
                  >
                    {t('public.pricing.bookNow')}
                  </Link>
                )}
              </div>
            </div>

            {/* Package Deal */}
            <div className="bg-white rounded-lg shadow-lg p-8">
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {t('public.pricing.package.title')}
                </h3>
                <div className="text-4xl font-bold text-blue-600 mb-4">
                  €320
                </div>
                <p className="text-gray-600 mb-6">
                  {t('public.pricing.package.description')}
                </p>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.package.feature1')}
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.package.feature2')}
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    {t('public.pricing.package.feature3')}
                  </li>
                </ul>
                {!user ? (
                  <Link
                    to="/register"
                    className="btn-primary w-full"
                  >
                    {t('public.pricing.buyPackage')}
                  </Link>
                ) : (
                  <Link
                    to="/dashboard"
                    className="btn-primary w-full"
                  >
                    {t('public.pricing.buyPackage')}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {t('public.contact.title')}
          </h2>
          <p className="text-xl text-gray-600">
            {t('public.contact.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div className="space-y-8">
            <div className="flex items-start">
              <div className="bg-blue-100 rounded-full p-3 mr-4">
                <MapPin className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t('public.contact.location.title')}
                </h3>
                <p className="text-gray-600">
                  {t('public.contact.location.address')}
                </p>
              </div>
            </div>

            <div className="flex items-start">
              <div className="bg-blue-100 rounded-full p-3 mr-4">
                <Phone className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t('public.contact.phone.title')}
                </h3>
                <p className="text-gray-600">
                  <a href="tel:+33123456789" className="hover:text-blue-600">
                    +33 1 23 45 67 89
                  </a>
                </p>
              </div>
            </div>

            <div className="flex items-start">
              <div className="bg-blue-100 rounded-full p-3 mr-4">
                <Clock className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t('public.contact.hours.title')}
                </h3>
                <p className="text-gray-600">
                  {t('public.contact.hours.schedule')}
                </p>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="bg-blue-50 rounded-lg p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              {t('public.contact.cta.title')}
            </h3>
            <p className="text-gray-600 mb-6">
              {t('public.contact.cta.description')}
            </p>
            {!user ? (
              <div className="space-y-4">
                <Link
                  to="/register"
                  className="btn-primary w-full"
                >
                  {t('public.contact.cta.register')}
                </Link>
                <Link
                  to="/login"
                  className="btn-secondary w-full"
                >
                  {t('public.contact.cta.login')}
                </Link>
              </div>
            ) : (
              <Link
                to="/dashboard"
                className="btn-primary w-full"
              >
                {t('public.contact.cta.dashboard')}
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default PublicHome;

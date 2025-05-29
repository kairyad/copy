import React from 'react';
import CopyGeneratorForm from '@/components/CopyGeneratorForm';
import { useTranslation } from 'react-i18next';

const EmailPage: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">{t("email")}</h1>
      <CopyGeneratorForm copyType="email" />
    </div>
  );
};

export default EmailPage;
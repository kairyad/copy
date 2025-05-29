import React from 'react';
import CopyGeneratorForm from '@/components/CopyGeneratorForm';
import { useTranslation } from 'react-i18next';

const WhatsappPage: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">{t("whatsapp")}</h1>
      <CopyGeneratorForm copyType="whatsapp" />
    </div>
  );
};

export default WhatsappPage;
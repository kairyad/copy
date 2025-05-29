import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useTranslation } from 'react-i18next';

const Dashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-gray-950 p-4 rounded-lg shadow-md">
      <div className="text-center space-y-6">
        <h1 className="text-5xl font-extrabold text-gray-900 dark:text-white">
          {t("dashboard_welcome")}
        </h1>
        <p className="text-xl text-gray-700 dark:text-gray-300 max-w-2xl mx-auto">
          {t("dashboard_description")}
        </p>
        <div className="flex justify-center">
          <Button
            onClick={() => navigate('/headlines')}
            className="px-8 py-3 text-lg font-semibold rounded-lg shadow-md transition-transform transform hover:scale-105"
          >
            {t("start_generating_copy")}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
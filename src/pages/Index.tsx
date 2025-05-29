import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        console.error("No active session found:", sessionError);
        navigate('/login');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('first_name, last_name, plan')
        .eq('id', session.user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        console.error("Error fetching profile in Index page:", profileError);
        navigate('/onboarding');
        return;
      }

      if (profile && profile.first_name && profile.last_name && profile.plan) {
        navigate('/dashboard');
      } else {
        navigate('/onboarding');
      }
    };
    checkSession();
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-gray-900 text-gray-900 dark:text-white p-4">
      <div className="text-center space-y-6">
        <h1 className="text-5xl font-extrabold text-gray-900 dark:text-white mb-4 animate-fade-in">
          CopyGenius AI
        </h1>
        <p className="text-xl font-light text-gray-700 dark:text-gray-300">
          {t("checking_session")}
        </p>
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-gray-600 dark:text-gray-400" />
      </div>
    </div>
  );
};

export default Index;
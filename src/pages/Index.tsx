import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react'; // Importe o ícone de carregamento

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

      // Check if user profile is complete
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('first_name, last_name, plan')
        .eq('id', session.user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') { // PGRST116 means "no rows found"
        console.error("Error fetching profile in Index page:", profileError);
        // Even if error, try to navigate to onboarding to allow completion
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
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600 dark:from-gray-900 dark:to-black text-white p-4">
      <div className="text-center space-y-6">
        <h1 className="text-6xl font-extrabold tracking-tight animate-pulse">
          CopyGenius AI
        </h1>
        <p className="text-xl font-light text-blue-100 dark:text-gray-300">
          {t("checking_session")}
        </p>
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-200 dark:text-gray-400" />
      </div>
    </div>
  );
};

export default Index;
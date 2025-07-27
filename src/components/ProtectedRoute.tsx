import { useEffect, useState } from 'react';
import { useNavigate, Outlet } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Session } from '@supabase/supabase-js';
import { MadeWithDyad } from './made-with-dyad';
import { showError } from '@/utils/toast';
import { useTranslation } from 'react-i18next';

const ProtectedRoute = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const checkAuthAndProfile = async () => {
      setLoading(true);
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session || !session.access_token) { // Ensure access_token exists
        console.error("No active session or access token found:", sessionError);
        navigate('/login');
        setLoading(false);
        return;
      }

      setSession(session);

      // Check if user profile is complete
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('first_name, last_name, plan')
        .eq('id', session.user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') { // PGRST116 means "no rows found"
        console.error("Error fetching profile in ProtectedRoute:", profileError);
        showError(t("failed_to_load_profile"));
        // Still navigate to onboarding to allow user to complete
        navigate('/onboarding');
        setLoading(false);
        return;
      }

      if (!profile || !profile.first_name || !profile.last_name || !profile.plan) {
        navigate('/onboarding');
      }
      setLoading(false);
    };

    checkAuthAndProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session || !session.access_token) { // Ensure access_token exists
        navigate('/login');
      } else {
        // Re-check profile on auth state change (e.g., after a refresh or re-login)
        checkAuthAndProfile();
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, t]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Loading...</p>
      </div>
    );
  }

  if (!session) {
    // This case should ideally be handled by the initial check and redirect
    return null;
  }

  return (
    <>
      <Outlet />
      <MadeWithDyad />
    </>
  );
);
};

export default ProtectedRoute;
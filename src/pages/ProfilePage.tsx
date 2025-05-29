import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { User } from 'lucide-react';
import { showError } from '@/utils/toast';

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  plan: string;
}

const ProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [copiesGenerated, setCopiesGenerated] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const getCopyLimit = (plan: string): number | 'unlimited' => {
    switch (plan) {
      case 'free':
        return 3;
      case 'start':
        return 60;
      case 'performance':
        return 'unlimited';
      default:
        return 0; // Should not happen
    }
  };

  useEffect(() => {
    const fetchUserData = async () => {
      setLoading(true);
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();

        if (userError || !user) {
          showError(t("failed_to_load_user_data"));
          setLoading(false);
          return;
        }

        setUserEmail(user.email);

        // Fetch profile data
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profileError) {
          console.error("Error fetching profile:", profileError);
          showError(t("failed_to_load_profile"));
          setLoading(false);
          return;
        }
        setProfile(profileData);

        // Fetch generated copies count
        const { count, error: copiesError } = await supabase
          .from('generated_copies')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id);

        if (copiesError) {
          console.error("Error fetching generated copies count:", copiesError);
          showError(t("failed_to_load_copies_count"));
          setLoading(false);
          return;
        }
        setCopiesGenerated(count || 0);

      } catch (error) {
        console.error("Unexpected error fetching user data:", error);
        showError(t("an_unexpected_error_occurred"));
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [t]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-700 dark:text-gray-300">{t("loading_profile")}</p>
      </div>
    );
  }

  const currentPlan = profile?.plan || 'free';
  const copyLimit = getCopyLimit(currentPlan);
  const copiesRemaining = copyLimit === 'unlimited' ? t("unlimited") : Math.max(0, copyLimit - copiesGenerated);

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white flex items-center gap-2">
        <User className="h-7 w-7" /> {t("profile_page_title")}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-white dark:bg-gray-800 shadow-md">
          <CardHeader>
            <CardTitle className="text-gray-900 dark:text-white">{t("user_information")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="firstName">{t("first_name")}</Label>
              <Input id="firstName" value={profile?.first_name || ''} readOnly className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-200" />
            </div>
            <div>
              <Label htmlFor="lastName">{t("last_name")}</Label>
              <Input id="lastName" value={profile?.last_name || ''} readOnly className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-200" />
            </div>
            <div>
              <Label htmlFor="email">{t("email")}</Label>
              <Input id="email" value={userEmail || ''} readOnly className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-gray-800 shadow-md">
          <CardHeader>
            <CardTitle className="text-gray-900 dark:text-white">{t("your_plan")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>{t("current_plan")}</Label>
              <p className="text-lg font-semibold text-primary dark:text-primary-foreground mt-1">
                {t(currentPlan.toLowerCase() + "_plan")}
              </p>
            </div>
            <div>
              <Label>{t("copies_generated")}</Label>
              <p className="text-lg text-gray-700 dark:text-gray-300 mt-1">
                {copiesGenerated}
              </p>
            </div>
            <div>
              <Label>{t("copy_limit")}</Label>
              <p className="text-lg text-gray-700 dark:text-gray-300 mt-1">
                {copyLimit === 'unlimited' ? t("unlimited") : `${copyLimit} ${t("copies")}`}
              </p>
            </div>
            <div>
              <Label>{t("copies_remaining")}</Label>
              <p className="text-lg font-bold text-green-600 dark:text-green-400 mt-1">
                {copiesRemaining}
              </p>
            </div>
            <Button className="w-full mt-4">
              {t("upgrade_plan")}
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">{t("available_plans")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white dark:bg-gray-800 shadow-md border-2 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-center text-gray-900 dark:text-white">{t("free_plan")}</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-2">
              <p className="text-4xl font-bold text-primary dark:text-primary-foreground">0</p>
              <p className="text-gray-600 dark:text-gray-400">{t("free_plan_description")}</p>
              <ul className="text-left text-gray-700 dark:text-gray-300 list-disc list-inside mt-4">
                <li>{t("free_plan_feature_1")}</li>
                <li>{t("free_plan_feature_2")}</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 shadow-md border-2 border-blue-500 dark:border-blue-400">
            <CardHeader>
              <CardTitle className="text-center text-blue-600 dark:text-blue-400">{t("start_plan")}</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-2">
              <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">R$49</p>
              <p className="text-gray-600 dark:text-gray-400">{t("start_plan_description")}</p>
              <ul className="text-left text-gray-700 dark:text-gray-300 list-disc list-inside mt-4">
                <li>{t("start_plan_feature_1")}</li>
                <li>{t("start_plan_feature_2")}</li>
                <li>{t("start_plan_feature_3")}</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 shadow-md border-2 border-green-500 dark:border-green-400">
            <CardHeader>
              <CardTitle className="text-center text-green-600 dark:text-green-400">{t("performance_plan")}</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-2">
              <p className="text-4xl font-bold text-green-600 dark:text-green-400">R$99</p>
              <p className="text-gray-600 dark:text-gray-400">{t("performance_plan_description")}</p>
              <ul className="text-left text-gray-700 dark:text-gray-300 list-disc list-inside mt-4">
                <li>{t("performance_plan_feature_1")}</li>
                <li>{t("performance_plan_feature_2")}</li>
                <li>{t("performance_plan_feature_3")}</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
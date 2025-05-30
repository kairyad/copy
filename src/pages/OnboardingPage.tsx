import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { showError, showSuccess, showLoading, dismissToast } from '@/utils/toast';

const formSchema = z.object({
  first_name: z.string().min(1, { message: "First name is required." }),
  last_name: z.string().min(1, { message: "Last name is required." }),
  plan: z.enum(['free', 'start', 'performance'], {
    errorMap: () => ({ message: "Please select a plan." }),
  }),
});

const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      plan: 'free', // Default to free plan
    },
  });

  useEffect(() => {
    const checkProfile = async () => {
      setLoading(true);
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        showError(t("not_authenticated_error"));
        navigate('/login');
        return;
      }

      setUserEmail(user.email);

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('first_name, last_name, plan')
        .eq('id', user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') { // PGRST116 means "no rows found"
        console.error("Error fetching profile:", profileError);
        showError(t("failed_to_load_profile"));
        setLoading(false);
        return;
      }

      if (profile && profile.first_name && profile.last_name && profile.plan) {
        // Profile is complete, redirect to dashboard
        navigate('/dashboard');
      } else if (profile) {
        // Profile exists but is incomplete, pre-fill form
        form.reset({
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          plan: (profile.plan as 'free' | 'start' | 'performance') || 'free',
        });
      }
      setLoading(false);
    };

    checkProfile();
  }, [navigate, t, form]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    const loadingToastId = showLoading(t("saving_profile_message"));
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        showError(t("not_authenticated_error"));
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          first_name: values.first_name,
          last_name: values.last_name,
          plan: values.plan,
        }, { onConflict: 'id' }); // Use upsert to insert or update

      if (error) {
        console.error("Error saving profile:", error);
        showError(t("failed_to_save_profile"));
        return;
      }

      showSuccess(t("profile_saved_successfully"));
      navigate('/dashboard');
    } catch (error: any) {
      console.error("Unexpected error during profile save:", error);
      showError(error.message || t("an_unexpected_error_occurred"));
    } finally {
      dismissToast(loadingToastId);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">{t("loading_profile")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md dark:bg-gray-800">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">
          {t("complete_your_profile")}
        </h2>
        <p className="text-center text-gray-700 dark:text-gray-300">
          {t("onboarding_prompt")}
        </p>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="email">{t("email")}</Label>
              <Input id="email" value={userEmail || ''} readOnly className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-200" />
            </div>
            <FormField
              control={form.control}
              name="first_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("first_name")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("first_name_placeholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="last_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("last_name")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("last_name_placeholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="plan"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("choose_your_plan")}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("select_a_plan")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="free">{t("free_plan")}</SelectItem>
                      <SelectItem value="start">{t("start_plan")}</SelectItem>
                      <SelectItem value="performance">{t("performance_plan")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">
              {t("save_profile")}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default OnboardingPage;
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { showSuccess, showError, showLoading, dismissToast } from '@/utils/toast';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { Copy, Download } from 'lucide-react';

const formSchema = z.object({
  product: z.string().min(1, { message: "Product/Service is required." }),
  benefits: z.string().min(1, { message: "Benefits are required." }),
  objection: z.string().min(1, { message: "Common Objection is required." }),
  target_audience: z.string().min(1, { message: "Target Audience is required." }),
});

interface CopyGeneratorFormProps {
  copyType: 'headline' | 'vsl' | 'ad' | 'email' | 'whatsapp';
}

const CopyGeneratorForm: React.FC<CopyGeneratorFormProps> = ({ copyType }) => {
  const { t, i18n } = useTranslation();
  const [generatedText, setGeneratedText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      product: '',
      benefits: '',
      objection: '',
      target_audience: '',
    },
  });

  useEffect(() => {
    console.log("VITE_BACKEND_URL:", process.env.VITE_BACKEND_URL);
    if (!process.env.VITE_BACKEND_URL) {
      showError(t("backend_url_missing_error"));
    }
  }, [t]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    const loadingToastId = showLoading(t("generating_copy_message"));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.access_token) { // Ensure access_token exists
        showError(t("not_authenticated_error"));
        dismissToast(loadingToastId);
        setIsLoading(false);
        return;
      }

      const token = session.access_token;
      console.log("Frontend: Token being sent (first 10 chars):", token.substring(0, 10) + "..."); // Log token snippet
      const backendUrl = process.env.VITE_BACKEND_URL;

      if (!backendUrl) {
        throw new Error(t("backend_url_missing_error"));
      }

      console.log("Sending request to:", backendUrl);
      console.log("Auth Token being sent:", token ? "Token present" : "Token missing", token);
      console.log("Authorization Header:", `Bearer ${token}`);

      const requestBody = {
        ...values,
        copy_type: copyType, // Pass copyType in the request body
      };

      const response = await fetch(backendUrl, { // Call the base function URL
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || t("failed_to_generate_copy"));
      }

      const data = await response.json();
      setGeneratedText(data.generatedText);
      showSuccess(t("copy_generated_successfully"));
    } catch (error: any) {
      console.error("Error generating copy:", error);
      showError(error.message || t("failed_to_generate_copy"));
    } finally {
      dismissToast(loadingToastId);
      setIsLoading(false);
    }
  };

  const handleCopyToClipboard = () => {
    if (generatedText) {
      navigator.clipboard.writeText(generatedText);
      showSuccess(t("copied_to_clipboard"));
    }
  };

  const handleExport = (format: 'txt' | 'html') => {
    if (!generatedText) {
      showError(t("no_copy_to_export"));
      return;
    }

    const filename = `${copyType}_copy.${format}`;
    let content = generatedText;
    let mimeType = 'text/plain';

    if (format === 'html') {
      content = `<!DOCTYPE html>
<html lang="${i18n.language}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${copyType.charAt(0).toUpperCase() + copyType.slice(1)} Copy</title>
    <style>
        body { font-family: sans-serif; line-height: 1.6; margin: 20px; }
        pre { white-space: pre-wrap; word-wrap: break-word; background-color: #f4f4f4; padding: 15px; border-radius: 5px; }
    </style>
</head>
<body>
    <h1>${copyType.charAt(0).toUpperCase() + copyType.slice(1)} Copy</h1>
    <pre>${generatedText}</pre>
</body>
</html>`;
      mimeType = 'text/html';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showSuccess(t("export_successful"));
  };

  return (
    <div className="p-6 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="product"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("product_service")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("product_service_placeholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="benefits"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("benefits")}</FormLabel>
                <FormControl>
                  <Textarea placeholder={t("benefits_placeholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="objection"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("common_objection")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("common_objection_placeholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="target_audience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("target_audience")}</FormLabel>
                <FormControl>
                  <Input placeholder={t("target_audience_placeholder")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? t("generating_copy") : t("generate_copy")}
          </Button>
        </form>
      </Form>

      {generatedText && (
        <div className="mt-8 space-y-4">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{t("generated_copy")}</h3>
          <div className="relative bg-gray-50 dark:bg-gray-700 p-4 rounded-md border border-gray-200 dark:border-gray-600">
            <pre className="whitespace-pre-wrap break-words text-gray-800 dark:text-gray-200">
              {generatedText}
            </pre>
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              onClick={handleCopyToClipboard}
              title={t("copy_to_clipboard")}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => handleExport('txt')}>
              <Download className="h-4 w-4 mr-2" /> {t("export_txt")}
            </Button>
            <Button variant="outline" onClick={() => handleExport('html')}>
              <Download className="h-4 w-4 mr-2" /> {t("export_html")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CopyGeneratorForm;
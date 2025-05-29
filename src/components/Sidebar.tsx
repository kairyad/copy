import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Home, Megaphone, Video, Mail, MessageSquare, Newspaper, User } from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import { Button } from './ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

const Sidebar: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { name: t("dashboard"), path: "/dashboard", icon: Home },
    { name: t("headline"), path: "/headlines", icon: Megaphone },
    { name: t("vsl"), path: "/vsl", icon: Video },
    { name: t("ad"), path: "/ad", icon: Newspaper },
    { name: t("email"), path: "/email", icon: Mail },
    { name: t("whatsapp"), path: "/whatsapp", icon: MessageSquare },
    { name: t("profile"), path: "/profile", icon: User },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-full bg-sidebar dark:bg-sidebar-background text-sidebar-foreground dark:text-sidebar-foreground border-r border-sidebar-border dark:border-sidebar-border p-4">
      <div className="flex-grow">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold text-sidebar-primary dark:text-sidebar-primary-foreground">
            CopyGenius AI
          </h2>
        </div>
        <nav className="space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors",
                location.pathname === item.path && "bg-sidebar-accent text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-auto space-y-4">
        <LanguageSwitcher />
        <Button
          variant="outline"
          onClick={handleLogout}
          className="w-full text-sidebar-foreground border-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          {t("logout")}
        </Button>
      </div>
    </div>
  );
};

export default Sidebar;
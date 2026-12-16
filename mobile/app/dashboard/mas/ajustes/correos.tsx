import { useLang } from '@/lib/i18n/LangProvider';
import { SettingsPageWrapper } from '@/components/SettingsPageWrapper';
import { EmailTemplatesSection } from '@/components/EmailTemplatesSection';
import { AutoRemindersSection } from '@/components/AutoRemindersSection';

export default function CorreosPage() {
  const { t } = useLang();
  return (
    <SettingsPageWrapper title={t.dashboard.settings.tabs.correos}>
      <EmailTemplatesSection />
      <AutoRemindersSection />
    </SettingsPageWrapper>
  );
}

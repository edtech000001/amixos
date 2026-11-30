import { useLang } from '@/lib/i18n/LangProvider';
import { SettingsPageWrapper } from '@/components/SettingsPageWrapper';
import { EmailTemplatesSection } from '@/components/EmailTemplatesSection';

export default function CorreosPage() {
  const { t } = useLang();
  return (
    <SettingsPageWrapper title={t.dashboard.settings.tabs.correos}>
      <EmailTemplatesSection />
    </SettingsPageWrapper>
  );
}

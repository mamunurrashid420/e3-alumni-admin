import { useSiteSettings } from '@/hooks/useSiteSettings';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LeadershipSection } from '@/components/settings/LeadershipSection';
import { NoticeTickerSection } from '@/components/settings/NoticeTickerSection';
import { PaymentSection } from '@/components/settings/PaymentSection';
import { FooterSocialSection } from '@/components/settings/FooterSocialSection';

function sectionKey(values: unknown): string {
  return JSON.stringify(values);
}

export function SiteSettingsPage() {
  const { settings, loading, error, save, reload } = useSiteSettings();

  if (loading && !settings) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-border border-t-blue-600 rounded-full animate-spin" />
          <div className="text-lg">Loading...</div>
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
          <CardDescription>{error ?? 'Could not load the site settings.'}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => reload()}>Retry</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl xl:text-3xl font-bold">Site Settings</h1>
        <p className="text-sm lg:text-base text-muted-foreground mt-1">
          Content shown on the public website. Each section is saved separately.
        </p>
      </div>

      {/* Each section is keyed by its own saved values: it remounts with fresh form state after its
          values change, while saving another section leaves its unsaved edits alone. */}
      <LeadershipSection settings={settings} onSave={save} />
      <NoticeTickerSection key={sectionKey(settings.notice_ticker)} settings={settings} onSave={save} />
      <PaymentSection key={sectionKey(settings.payment)} settings={settings} onSave={save} />
      <FooterSocialSection key={sectionKey([settings.footer, settings.social])} settings={settings} onSave={save} />
    </div>
  );
}

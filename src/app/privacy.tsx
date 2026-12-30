import { DeveloperCard } from '../components/Developer';
import { Card, P, Screen } from '../components/ui';

const SECTIONS: [string, string][] = [
  ['Effective date', '30 December 2026'],
  ['What is stored', 'Your notes, tags, events and settings are stored in the app\'s private storage on this phone. No account is needed. Android cloud backup is turned off for this app.'],
  ['What leaves the phone', 'The app has no analytics or advertising. Data leaves the phone only when you sync with Google Calendar, share an export or backup, open a support link, or use a cloud AI feature after giving consent.'],
  ['Google Calendar', 'If you connect it, the app reads and changes events on your primary Google calendar and uploads events made on this phone. Event titles and times are cached on this phone. Google data is used only to show and sync your calendar: it is not sold, used for ads, sent to AI services or read by the developer. Disconnect in Settings at any time. The app\'s use of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements.'],
  ['Location', 'The app does not read your phone\'s location. Prayer times use the coordinates saved in Settings.'],
  ['Voice input', 'Dictation is done by your keyboard app, under that app\'s privacy policy. The app does not record audio.'],
  ['Security', 'The local database is protected by Android app sandboxing. It is not separately encrypted. Exports and backups are not encrypted.'],
  ['Deletion', 'Settings → Delete all my data erases notes, events, settings and cached exports, and disconnects Google. It does not delete events already in Google Calendar. Uninstalling the app also removes them. Copies you shared elsewhere remain there.'],
];

export default function Privacy() {
  return (
    <Screen>
      {SECTIONS.map(([t, body]) => <Card key={t} title={t}><P>{body}</P></Card>)}
      <DeveloperCard />
    </Screen>
  );
}

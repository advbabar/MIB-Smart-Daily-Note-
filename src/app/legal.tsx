import { DeveloperCard } from '../components/Developer';
import { Card, P, Screen } from '../components/ui';
import { APP_NAME } from '../config/developer';

const SECTIONS: [string, string][] = [
  ['Terms of use', `${APP_NAME} is provided as is. Keep your own backups of important information.`],
  ['Dates and prayer times', 'Bangla and Hijri dates and prayer times are calculated. They can differ from official or local announcements.'],
  ['Reminders and legal deadlines', 'Do not rely on this app as the only record of a court date, limitation period, payment or other deadline.'],
  ['Open-source software', 'The app uses open-source libraries, including React Native, Expo and adhan, and the Noto fonts (SIL Open Font License). Their licences apply.'],
];

export default function Legal() {
  return (
    <Screen>
      {SECTIONS.map(([t, body]) => <Card key={t} title={t}><P>{body}</P></Card>)}
      <DeveloperCard />
    </Screen>
  );
}

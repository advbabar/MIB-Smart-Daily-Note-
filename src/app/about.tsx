import Constants from 'expo-constants';
import { DeveloperCard } from '../components/Developer';
import { Card, P, Screen } from '../components/ui';
import { APP_NAME } from '../config/developer';

export default function About() {
  return (
    <Screen>
      <Card title={APP_NAME}>
        <P>Version {Constants.expoConfig?.version}</P>
        <P>Offline-first daily notes with Gregorian, Bangla and Hijri dates.</P>
      </Card>
      <DeveloperCard />
    </Screen>
  );
}

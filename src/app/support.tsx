import { DeveloperCard } from '../components/Developer';
import { Card, P, Screen } from '../components/ui';

export default function Support() {
  return (
    <Screen>
      <Card title="Need help?">
        <P>Email or message the developer. Include your phone model, Android version and what happened. Do not send private notes.</P>
      </Card>
      <DeveloperCard />
    </Screen>
  );
}

import { Linking } from 'react-native';
import { DEVELOPER } from '../config/developer';
import { Button, Card, P } from './ui';

export const DeveloperCard = () => (
  <Card title="Developer & Support">
    <P>{DEVELOPER.name}</P>
    <Button kind="ghost" label={DEVELOPER.email} onPress={() => Linking.openURL(`mailto:${DEVELOPER.email}`)} />
    <Button kind="ghost" label={DEVELOPER.facebook} onPress={() => Linking.openURL(DEVELOPER.facebook)} />
  </Card>
);

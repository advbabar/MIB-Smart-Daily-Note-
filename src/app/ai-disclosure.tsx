import { DeveloperCard } from '../components/Developer';
import { Card, P, Screen } from '../components/ui';
import { AI_PROXY_URL } from '../services/aiProxy';

export default function AiDisclosure() {
  return (
    <Screen>
      <Card title="On your phone"><P>The voice-dump parser uses fixed rules and runs on your device. It can misread dates and times, so review each event before saving.</P></Card>
      <Card title="Cloud AI">
        <P>{AI_PROXY_URL
          ? `When you turn on consent and tap an AI action, the text in the AI Hub box is sent over HTTPS to ${AI_PROXY_URL}, which may pass it to an AI model provider. Do not send confidential client or personal information unless you accept this.`
          : 'This build has no cloud AI service configured. No text is sent to any AI provider.'}</P>
        <P>AI output can be wrong. It is not legal, medical or religious advice.</P>
      </Card>
      <DeveloperCard />
    </Screen>
  );
}

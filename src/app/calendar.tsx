// The Calendar tab became Overview (time outside) in v1.2. Plans moved to the Invites tab.
import { Redirect } from 'expo-router';

export default function Calendar() {
  return <Redirect href="/overview" />;
}

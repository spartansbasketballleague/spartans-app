import { Redirect } from 'expo-router';

// The account screen now lives in the "My Account" tab; old links land there.
export default function AccountRedirect() {
  return <Redirect href="/me" />;
}

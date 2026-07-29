import { Redirect } from 'expo-router';

/** Accounts live under Settings → Masters. Keep route for old deep links. */
export default function AccountsTabRedirect() {
  return <Redirect href="/settings/accounts" />;
}

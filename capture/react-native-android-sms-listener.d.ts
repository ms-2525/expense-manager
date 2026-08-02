declare module 'react-native-android-sms-listener' {
  export type ReceivedSmsMessage = {
    originatingAddress: string;
    body: string;
  };

  type CancellableSubscription = {
    remove: () => void;
  };

  const SmsListener: {
    addListener: (listener: (message: ReceivedSmsMessage) => void) => CancellableSubscription;
  };

  export default SmsListener;
}

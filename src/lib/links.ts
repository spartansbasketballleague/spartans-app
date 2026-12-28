import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';
import { color } from '@/theme';

/** Opens a web page inside the app (Safari view on iPhone, Chrome tab on Android). */
export async function openInApp(url: string) {
  try {
    await WebBrowser.openBrowserAsync(url, {
      controlsColor: color.orange,
      toolbarColor: color.ink,
      dismissButtonStyle: 'done',
      enableBarCollapsing: true,
    });
  } catch {
    Linking.openURL(url).catch(() => {});
  }
}

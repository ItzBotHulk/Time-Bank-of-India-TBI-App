import React from 'react';
import { WelcomeSplashScreen, WelcomeSplashScreenProps } from './WelcomeSplashScreen';

export type LanguageSelectScreenProps = WelcomeSplashScreenProps;

export const LanguageSelectScreen: React.FC<LanguageSelectScreenProps> = (props) => {
  return <WelcomeSplashScreen {...props} />;
};

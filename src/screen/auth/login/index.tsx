import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { View } from 'react-native'
import { useIsFocused } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import styles from './styles'
import appColors from '../../../theme/appColors'
import { Background, Header } from '../component'
import { LoginView } from './component/'
import { useValues } from '../../../utils/context/index'
import { AppDispatch } from '../../../api/store/index'
import { userLogin } from '../../../api/store/action/index'
import { notificationHelper } from '../../../commonComponents'
import { DriverLoginInterface } from '../../../api/interface/authInterface'
import { getValue, setValue } from '../../../utils/localstorage'
import { useAppNavigation } from '../../../utils/navigation'
import { getFcmToken } from '../../../utils/pushNotificationHandler'

export function Login() {
  const [cca2, setCca2] = useState('US');
  const { isDark, setToken } = useValues()
  const dispatch = useDispatch<AppDispatch>()
  const navigation = useAppNavigation()
  const [phoneNumber, setPhoneNumber] = useState('')
  const [countryCode, setCountryCode] = useState('+1')
  const [demouser, setDemouser] = useState(false)
  const { translateData } = useSelector(state => state.setting)
  const [fcmToken, setFcmToken] = useState('')
  const isFocused = useIsFocused();
  const formattedCountryCode = useMemo(() => {
    return countryCode.startsWith('+') ? countryCode.substring(1) : countryCode
  }, [countryCode])


  useEffect(() => {

    const fetchToken = async () => {
      try {
        const fcmToken = await getValue('fcmToken');
        if (fcmToken) {
          setFcmToken(fcmToken);
        } else {

          const newToken = await getFcmToken();
          if (newToken) {

            setFcmToken(newToken);
            await setValue('fcmToken', newToken);
          }
        }
      } catch (error) {
        console.error("Error fetching FCM token:", error);
      }
    };
    if (isFocused) {
      fetchToken();
    }

  }, [isFocused]);


  const gotoOTP = useCallback(async () => {
    const payload: DriverLoginInterface = {
      email_or_phone: phoneNumber,
      country_code: formattedCountryCode,
      fcm_token: fcmToken
    };

    try {
      const res = await dispatch(userLogin(payload)).unwrap();
      if (res?.success) {
        navigation.navigate('Otp', {
          countryCode, phoneNumber, demouser, cca2
        });
        notificationHelper(
          '',
          translateData?.otpSend || 'OTP has been sent.',
          'success',
        );

      } else {
        notificationHelper('', res.message, 'error');
      }
    } catch (error) {
      notificationHelper('', 'Login failed. Please try again.', 'error');
      console.error('Login error:', error);
    }
  }, [
    dispatch,
    phoneNumber,
    formattedCountryCode,
    navigation,
    demouser,
    translateData,
  ]);




  return (
    <View
      style={[
        styles.main,
        {
          backgroundColor: isDark
            ? appColors.darkThemeSub
            : appColors.graybackground,
        },
      ]}
    >
      <Header
        showBackButton={false}
        backgroundColor={isDark ? appColors.bgDark : appColors.graybackground}
      />
      <Background />

      <View style={styles.loginView}>
        <LoginView
          gotoOTP={gotoOTP}
          phoneNumber={phoneNumber}
          setPhoneNumber={setPhoneNumber}
          countryCode={countryCode}
          setCountryCode={setCountryCode}
          borderColor={
            isDark ? appColors.primaryFont : appColors.graybackground
          }
          setCca2={setCca2}
          demouser={demouser}
          setDemouser={setDemouser}
        />
      </View>
    </View>
  )
}

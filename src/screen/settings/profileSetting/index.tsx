import {
  View,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ScrollView,
  Text,
  Keyboard,
  Image,
} from 'react-native'
import React, { useState, useEffect } from 'react'
import appColors from '../../../theme/appColors'
import styles from './styles'
import {
  Button,
  Header,
  Input,
  notificationHelper,
} from '../../../commonComponents'
import { useNavigation, useTheme } from '@react-navigation/native'
import { useValues } from '../../../utils/context'
import { setValue, getValue, deleteValue } from '../../../utils/localstorage'
import { useDispatch, useSelector } from 'react-redux'
import CountryPicker, {
  Country,
  CountryCode,
} from 'react-native-country-picker-modal'; import { InputBox } from '../../auth/component'
import { selfDriverData } from '../../../api/store/action'
import { ImageContainer } from './imageContainer'
import { URL } from '../../../api/config'
import { windowHeight, windowWidth } from '../../../theme/appConstant'
import { useLoadingContext } from '../../../utils/loadingContext'
import { SkeletonEditProfile } from './skeletonEditProfile'
import { ValidatePhoneNumber } from '../../../utils/validation'
import Images from '../../../utils/images/images'
import { useAppRoute } from '../../../utils/navigation'

export function ProfileSetting() {

  const route = useAppRoute();
  const { goBack } = useNavigation()
  const navigation = useNavigation()
  const { viewRtlStyle } = useValues()
  const [showWarning, setShowWarning] = useState(false)
  const [emailFormatWarning, setEmailFormatWarning] = useState('')
  const { colors } = useTheme()
  const { isDark, rtl, textRtlStyle } = useValues()
  const { selfDriver } = useSelector(state => state.account)
  const [loadingShimmer, setLoadingShimmer] = useState(false)
  const { addressLoaded, setAddressLoaded } = useLoadingContext()
  const { translateData } = useSelector(state => state.setting)
  const [loading, setLoading] = useState(false)

  const rawCode = route.params?.countryCode ?? "1";
  const cleanCode = rawCode.replace('+', '');

  const [countryCode1, setCountryCode1] = useState({
    callingCode: [cleanCode],
    cca2: route?.params?.cca2 ?? 'US',
  });

  useEffect(() => {
    if (!addressLoaded) {
      setLoadingShimmer(true)
      setLoadingShimmer(false)
      setAddressLoaded(true)
    }
  }, [addressLoaded, setAddressLoaded])

  const [formData, setFormData] = useState({
    username: '',
    phoneNumber: '',
    email: '',
    countryCode: '',
  })
  const dispatch = useDispatch()
  const [countryCode, setCountryCode] = useState('+91')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [profileImg, setProfileImage] = useState()

  useEffect(() => {
    if (selfDriver) {
      setFormData({
        username: selfDriver.name || '',
        phoneNumber: selfDriver.phone || '',
        email: selfDriver.email || '',
        countryCode: selfDriver.country_code || '+91',
      })
    }
  }, [selfDriver])

  const handlePhoneNumberChange = (newPhoneNumber: string) => {
    const errorMsg = ValidatePhoneNumber(newPhoneNumber)
    setFormData(prevData => ({
      ...prevData,
      phoneNumber: newPhoneNumber,
    }))
    if (errorMsg) {
      setError(errorMsg)
      return
    }

    setError('')
  }

  const update = async () => {
    setLoading(true)
    const token = await getValue('token')

    try {
      const updateFormData = new FormData()
      updateFormData.append('name', formData.username)
      updateFormData.append('email', formData.email)
      updateFormData.append('country_code', formData.countryCode)
      updateFormData.append('phone', formData.phoneNumber)
      updateFormData.append('_method', 'PUT')

      if (profileImg) {
        updateFormData.append('profile_image', {
          uri: profileImg.uri,
          type: profileImg.type,
          name: profileImg.fileName,
        })
      }

      const response = await fetch(`${URL}/api/updateProfile`, {
        method: 'POST',
        body: updateFormData,
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.status === 403) {
        notificationHelper('', 'Please log in again.', 'error')
        await deleteValue('token')
        navigation.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        })
        return
      }

      if (!response.ok) {
        notificationHelper('', 'Failed to update profile', 'error')
      }
      dispatch(selfDriverData())
      notificationHelper(
        '',
        translateData.profileUpdatedSuccessfully,
        'success',
      )
      goBack()
      if (profileImg) {
        setValue('profile_image_uri', profileImg.uri)
      }
    } catch (error) {
      notificationHelper(
        '',
        'Profile update failed. Please try again.',
        'error',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (key: string, value: string) => {
    setFormData(prevData => ({
      ...prevData,
      [key]: value,
    }))

    if (key === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(value)) {
        setEmailFormatWarning('Invalid email format')
      } else {
        setEmailFormatWarning('')
      }
    }
  }

  const getData = img => {
    setProfileImage(img)
  }


  const [visible, setVisible] = useState(false);
  const onSelect = (selectedCountry: Country) => {
    setVisible(false);

    const newCallingCode = `+${selectedCountry.callingCode[0]}`;
    const newCca2 = selectedCountry.cca2;

    setCountryCode1({
      callingCode: [selectedCountry.callingCode[0]],
      cca2: newCca2,
    });

    setFormData(prev => ({
      ...prev,
      countryCode: newCallingCode,
    }));
  };


  return (
    <KeyboardAvoidingView
      style={styles.main}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : -200}
    >
      <Header title={translateData.profileSettings} />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.profileView,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {loadingShimmer ? (
            <SkeletonEditProfile />
          ) : (
            <>
              <View style={{ position: 'absolute', width: '100%', height: windowHeight(90) }}>
                <Image source={Images.profileBackground} style={{ width: '100%', height: windowHeight(12.9), bottom: windowHeight(7), borderTopLeftRadius: windowHeight(1), borderTopRightRadius: windowHeight(1) }} />
              </View>

              <ImageContainer data={selfDriver} storeProfile={getData} />
              <View style={styles.fieldView}>
                <Input
                  title={translateData.userName}
                  titleShow={true}
                  placeholder={translateData.enterUserName}
                  keyboardType="default"
                  value={formData.username}
                  onChangeText={text => handleChange('username', text)}
                  showWarning={showWarning && formData.username === ''}
                  warning={translateData.enterYouruserName}
                  backgroundColor={isDark ? appColors.bgDark : appColors.graybackground}
                  borderColor={isDark ? appColors.bgDark : appColors.graybackground}
                />
                <Text
                  style={[
                    styles.mobileNumber,
                    {
                      color: isDark ? appColors.white : appColors.primaryFont,
                      textAlign: textRtlStyle,
                    },
                  ]}
                >
                  {translateData.mobileNumber}
                </Text>
                <View
                  style={[
                    styles.countryContainer,
                    { flexDirection: viewRtlStyle },
                  ]}
                >
                  <View
                    style={[
                      styles.codeComponent,
                      { right: rtl ? windowWidth(2.5) : windowWidth(0) },
                    ]}
                  >

                    <View>
                      <TouchableOpacity
                        style={[styles.pickerButton, {
                          backgroundColor: isDark ? appColors.bgDark : appColors.graybackground,
                          borderColor: isDark ? appColors.bgDark : appColors.graybackground
                        },]}
                        onPress={() => setVisible(true)}
                      >
                        <CountryPicker
                          countryCode={countryCode1.cca2}
                          withFilter={true}
                          withFlag
                          withCallingCode
                          withAlphaFilter
                          withEmoji
                          onSelect={onSelect}
                          visible={visible}
                          onClose={() => setVisible(false)}
                        />

                        <Text style={[styles.codeText, { color: isDark ? appColors.white : appColors.black }]}>
                          +{countryCode1.callingCode[0]}
                        </Text>
                      </TouchableOpacity>

                    </View>
                  </View>
                  <InputBox
                    placeholder={translateData.enterPhone}
                    placeholderTextColor={
                      isDark ? appColors.darkText : appColors.secondaryFont
                    }
                    value={String(formData.phoneNumber)}
                    onChangeText={handlePhoneNumberChange}
                    keyboardType={'phone-pad'}
                    backgroundColors={isDark ? appColors.bgDark : appColors.graybackground}
                    backgroundColor={isDark ? appColors.bgDark : appColors.graybackground}
                    borderColor={isDark ? appColors.bgDark : appColors.graybackground}
                  />
                </View>
                {error && (
                  <Text style={[styles.errorText, { textAlign: textRtlStyle }]}>
                    {error}
                  </Text>
                )}
                <View style={styles.emailContainer}>
                  <Input
                    titleShow={true}
                    title={translateData.email}
                    placeholder={translateData.enterEmail}
                    keyboardType="email-address"
                    value={formData.email}
                    backgroundColor={isDark ? appColors.bgDark : appColors.graybackground}
                    borderColor={isDark ? appColors.bgDark : appColors.graybackground}
                    onChangeText={text => handleChange('email', text)}
                    showWarning={
                      showWarning &&
                      (formData.email === '' || emailFormatWarning !== '')
                    }
                    warning={
                      emailFormatWarning !== ''
                        ? `${translateData.enterYouremail}`
                        : `${translateData.emailVerify}`
                    }
                  />
                </View>
              </View>
            </>
          )}



        </View>

      </ScrollView>
      {!loadingShimmer && (
        <View style={styles.updateBtn}>
          <Button
            title={translateData.updateProfile}
            backgroundColor={appColors.primary}
            color={appColors.white}
            onPress={update}
            loading={loading}
          />
        </View>
      )}
    </KeyboardAvoidingView>
  )
}




{/* <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setShow(true)}
                      style={[
                        styles.countryCode,
                        {
                          backgroundColor: isDark ? appColors.bgDark : appColors.graybackground,
                          borderColor: isDark ? appColors.bgDark : appColors.graybackground
                        },
                      ]}
                    >
                      <Text style={styles.dialCode}>
                        {formData.countryCode || countryCode}
                      </Text>
                    </TouchableOpacity>

                    <CountryPicker
                      show={show}
                      pickerButtonOnPress={item => {
                        setCountryCode(item.dial_code)
                        setShow(false)
                      }}
                      style={{
                        modal: {
                          height: 500,
                          backgroundColor: colors.background,
                        },
                        countryName: {
                          color: colors.text,
                        },
                        dialCode: {
                          color: colors.text,
                        },
                        countryButtonStyles: {
                          backgroundColor: colors.card,
                          flexDirection: viewRtlStyle,
                        },
                        textInput: {
                          backgroundColor: colors.card,
                          color: colors.text,
                          textAlign: textRtlStyle,
                        },
                        line: { backgroundColor: colors.border },
                      }}
                      lang={''}
                      flatListProps={{
                        contentContainerStyle: { flexDirection: viewRtlStyle },
                      }}
                    /> */}
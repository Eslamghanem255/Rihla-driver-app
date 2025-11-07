import { View, Text, TouchableOpacity } from 'react-native'
import React, { useState } from 'react'
import Icons from '../../../../../utils/icons/icons'
import { ListItem } from '../'
import appColors from '../../../../../theme/appColors'
import { useValues } from '../../../../../utils/context'
import { useNavigation, useTheme } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import { clearValue } from '../../../../../utils/localstorage'
import { resetState } from '../../../../../api/store/reducers'
import { currentZone, deleteProfile, settingDataGet } from '../../../../../api/store/action'
import styles from './styles'
import { fontSizes, windowHeight } from '../../../../../theme/appConstant'
import { notificationHelper } from '../../../../../commonComponents'
import appFonts from '../../../../../theme/appFonts'
import { CommonModal } from '../../../../../commonComponents/commonModal'
import useSmartLocation from '../../../../../commonComponents/helper/locationHelper'

export function AlertZone() {
  const { textRtlStyle, viewRtlStyle } = useValues()
  const navigation = useNavigation()
  const dispatch = useDispatch()
  const { colors } = useTheme()
  const { translateData } = useSelector(state => state.setting)
  const [modalVisible, setModalVisible] = useState(false)
  const [modalVisible1, setModalVisible1] = useState(false)
  const { currentLatitude, currentLongitude } = useSmartLocation();


  const deleteAccount = () => {
    notificationHelper(
      '',
      'Account Deleted Successfully',
      'error',
    )
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    })
    clearValue()
    dispatch(deleteProfile())
    dispatch(settingDataGet())
    dispatch(currentZone({ lat: currentLatitude, lng: currentLongitude }));
  }

  const gotoLogout = () => {
    notificationHelper('', 'Logged Out Successfully', 'error')
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    })
    clearValue()
    dispatch(resetState())
    dispatch(settingDataGet())
    dispatch(currentZone({ lat: currentLatitude, lng: currentLongitude }));
  }

  return (
    <>
      <Text style={[styles.title, { textAlign: textRtlStyle, marginTop: windowHeight(1), fontFamily: appFonts.medium, color: appColors.primaryFont }]}>
        {translateData.alertZone}
      </Text>
      <View style={[styles.main, { backgroundColor: appColors.white }]}>
        <ListItem
          icon={<Icons.Delete />}
          text={translateData.deleteAccount}
          backgroundColor={appColors.alertIconBg}
          color={appColors.red}
          onPress={() => setModalVisible(true)}
        />
        <CommonModal
          isVisible={modalVisible}
          closeModal={() => setModalVisible(false)}
          onPress={() => setModalVisible(false)}
          value={
            <View style={{ backgroundColor: colors.card }}>
              <Text
                style={[
                  styles.title,
                  {
                    color: colors.text,
                    textAlign: 'center',
                    width: '65%',
                    alignSelf: 'center',
                  },
                ]}
              >
                {translateData.deleteAccountConfirm ||
                  'Are you sure you want to delete your account?'}
              </Text>

              <View style={[styles.modelButton, { flexDirection: viewRtlStyle }]}>
                <TouchableOpacity
                  activeOpacity={0.7}

                  style={[
                    styles.cancelButton,
                    { backgroundColor: appColors.graybackground },
                  ]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text
                    style={{
                      color: colors.text,
                      textAlign: 'center',
                      top: windowHeight(1.7),
                      fontFamily: appFonts.medium,
                      fontSize: fontSizes.FONT4,
                    }}
                  >
                    {translateData.cancel}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}

                  style={[
                    styles.cancelButton,
                    { backgroundColor: appColors.red },
                  ]}
                  onPress={deleteAccount}
                >
                  <Text
                    style={{
                      color: appColors.white,
                      textAlign: 'center',
                      top: windowHeight(1.7),
                      fontFamily: appFonts.medium,
                      fontSize: fontSizes.FONT4,
                    }}
                  >
                    {translateData.delete}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

          }
        />
        <CommonModal
          isVisible={modalVisible1}
          closeModal={() => setModalVisible1(false)}
          onPress={() => setModalVisible1(false)}
          value={
            <View style={{ backgroundColor: colors.card }}>
              <Text
                style={[
                  styles.title,
                  {
                    color: colors.text,
                    textAlign: 'center',
                    width: '65%',
                    alignSelf: 'center',
                  },
                ]}
              >
                {translateData.logoutConfirm}
              </Text>
              <View style={[styles.modelButton, { flexDirection: viewRtlStyle }]}>
                <TouchableOpacity
                  activeOpacity={0.7}

                  style={[
                    styles.cancelButton,
                    { backgroundColor: appColors.graybackground },
                  ]}
                  onPress={() => setModalVisible1(false)}
                >
                  <Text
                    style={{
                      color: colors.text,
                      textAlign: 'center',
                      top: windowHeight(1.7),
                      fontFamily: appFonts.medium,
                      fontSize: fontSizes.FONT4,
                    }}
                  >
                    {translateData.cancel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.7}

                  style={[
                    styles.cancelButton,
                    { backgroundColor: appColors.red },
                  ]}
                  onPress={gotoLogout}
                >
                  <Text
                    style={{
                      color: appColors.white,
                      textAlign: 'center',
                      top: windowHeight(1.7),
                      fontFamily: appFonts.medium,
                      fontSize: fontSizes.FONT4,
                    }}
                  >
                    {translateData.logout}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          }
        />
      </View>
      <TouchableOpacity onPress={() => setModalVisible1(true)} style={{ width: '100%', alignItems: 'center', marginTop: windowHeight(1) }}>
        <Text style={{ color: appColors.primary, fontFamily: appFonts.medium, fontSize: fontSizes.FONT4HALF, marginVertical: windowHeight(0.8) }}>{translateData.logout}</Text>
      </TouchableOpacity>
    </>
  )
}

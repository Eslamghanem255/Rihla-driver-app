
import React, { useEffect } from 'react'
import Navigation from './src/navigation'
import { AppContextProvider, useValues } from './src/utils/context'
import { Provider } from 'react-redux'
import store from './src/api/store'
import { MenuProvider } from 'react-native-popup-menu'
import { NotificationServices, requestUserPermission } from './src/utils/pushNotificationHandler'
import { LoadingProvider } from './src/utils/loadingContext'
import { NotifierRoot } from 'react-native-notifier'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Platform, StatusBar, View } from 'react-native'
import NotificationHelper from './src/commonComponents/helper/localNotificationhelper'
import appColors from './src/theme/appColors'
import { Verificationhelper } from './src/commonComponents/helper/verificationhelper'


const AppGuards = () => {
  Verificationhelper();
  return null;
};

const AppInner = () => {
  const { isDark } = useValues()
  const backgroundColor = isDark ? appColors.black : appColors.white
  const barStyle = isDark ? 'light-content' : 'dark-content'
  useEffect(() => {
    NotificationServices()
    requestUserPermission()
    NotificationHelper.configure()
  }, [])

  return (
    <>
      <StatusBar
        barStyle={barStyle}
        backgroundColor={Platform.OS === 'android' ? backgroundColor : undefined}
      />
      <AppGuards />
      <Navigation />
    </>
  )
}

const index = () => {


  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <MenuProvider>
        <View style={{ paddingTop: Platform.OS === 'ios' ? 60 : 0 }} />
        <Provider store={store}>
          <NotifierRoot />
          <LoadingProvider>
            <AppContextProvider>
              <AppInner />
            </AppContextProvider>
          </LoadingProvider>
        </Provider>
      </MenuProvider>
    </GestureHandlerRootView>
  )
}

export default index


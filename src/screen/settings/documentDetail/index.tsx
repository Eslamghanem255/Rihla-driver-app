import React, { useEffect, useState } from 'react'
import { ScrollView, View, Text, TouchableOpacity, Image } from 'react-native'
import DocumentPicker, { DocumentPickerResponse } from 'react-native-document-picker'
import appColors from '../../../theme/appColors'
import { useNavigation, useRoute, useTheme } from '@react-navigation/native'
import { TitleView } from '../../auth/component'
import styles from '../../auth/registration/documentVerify/styles'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RootStackParamList } from '../../../navigation/main/types'
import { Header, Button, notificationHelper } from '../../../commonComponents'
import { useDispatch, useSelector } from 'react-redux'
import { selfDriverData, documentGet } from '../../../api/store/action'
import documentstyles from './styles'
import Icons from '../../../utils/icons/icons'
import { getValue } from '../../../utils/localstorage'
import { windowHeight } from '../chat/context'
import { fontSizes, windowWidth } from '../../../theme/appConstant'
import { URL } from '../../../api/config'
import appFonts from '../../../theme/appFonts'
import DateTimePicker from '@react-native-community/datetimepicker';

type ProfileScreenProps = NativeStackNavigationProp<RootStackParamList>

export function DocumentDetail() {
  const { colors } = useTheme()
  const { goBack } = useNavigation<ProfileScreenProps>()
  const dispatch = useDispatch()
  const { selfDriver } = useSelector(state => state.account)
  const { documentData } = useSelector(state => state.documents)
  const { translateData } = useSelector(state => state.setting)
  const [uploadedDocuments, setUploadedDocuments] = useState<{ [slug: string]: DocumentPickerResponse | null }>({})
  const [showWarning, setShowWarning] = useState<{ [slug: string]: boolean }>({})
  const [documentLoad, setDocumentLoad] = useState(false)

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [currentSlug, setCurrentSlug] = useState(null);
  const [expiryDates, setExpiryDates] = useState({});

  const route = useRoute();
  const { NavValue } = route.params || {};

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate && currentSlug) {
      const formattedDate = selectedDate.toISOString().split('T')[0]; // 'YYYY-MM-DD'
      setExpiryDates(prev => ({
        ...prev,
        [currentSlug]: formattedDate,
      }));
    }
  };

  {
    showDatePicker && (
      <DateTimePicker
        value={new Date()}
        mode="date"
        display="default"
        onChange={handleDateChange}
      />
    )
  }


  useEffect(() => {
    dispatch(selfDriverData())
    dispatch(documentGet())
  }, [])

  useEffect(() => {
    if (selfDriver?.documents && documentData?.data?.length) {
      const newUploadedDocuments: {
        [slug: string]: DocumentPickerResponse | null
      } = {}
      documentData.data.forEach(doc => {
        const matched = selfDriver.documents.find(
          d => d.document?.id === doc.id || d.document_id === doc.id,
        )
        newUploadedDocuments[doc.slug] = matched
          ? {
            uri: matched.document_image_url || '',
            name: matched.document_no || '',
            type: 'image/jpeg',
            status: matched?.status,
            expired_at: matched?.expired_at
          }
          : null
      })
      setUploadedDocuments(newUploadedDocuments)
    }
  }, [selfDriver, documentData])

  const handleDocumentPick = async (slug: string) => {
    try {
      const res = await DocumentPicker.pick({
        type: [DocumentPicker.types.images],
      })
      const selectedFile = Array.isArray(res) ? res[0] : res

      setUploadedDocuments(prev => ({ ...prev, [slug]: selectedFile }))
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        console.error('Document pick error', err)
      }
    }
  }

  const gotoDocument = async () => {
    setDocumentLoad(true)
    const newWarnings: { [slug: string]: boolean } = {}
    const token = await getValue('token')

    documentData?.data?.forEach(doc => {
      if (!uploadedDocuments[doc.slug]) {
        newWarnings[doc.slug] = true
      }
    })

    if (Object.keys(newWarnings).length > 0) {
      setShowWarning(newWarnings)
      setDocumentLoad(false)
    } else {
      setShowWarning({})
      const formData = new FormData()


      Object.entries(uploadedDocuments).forEach(([slug, file], index) => {
        if (file) {
          formData.append(`documents[${index}][slug]`, slug)
          formData.append(`documents[${index}][file]`, {
            uri: file.uri,
            type: file.type,
            name: file.name,
          })

        }
      })
      const missingFields = documentData?.data
        ?.filter(doc => {
          const file = uploadedDocuments[doc.slug]
          return !file?.uri
        })
        ?.map(doc => doc.name)

      if (missingFields?.length > 0) {
        notificationHelper(
          '',
          `Please upload the following document${missingFields.length > 1 ? 's' : ''}:\n\n${missingFields.join(', ')}`,
          'error'
        )
        setDocumentLoad(false)
        return
      }



      const response = await fetch(
        `${URL}/api/update/document`,
        {
          method: 'POST',
          body: formData,
          headers: {
            'Content-Type': 'multipart/form-data',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        },
      )

      const rawText = await response.text()
      const responseData = JSON.parse(rawText)

      if (!response.ok) {
        console.error('HTTP error! Status:', response.status)
        notificationHelper('', responseData.message, 'error')
        setDocumentLoad(false)
        return
      }
      setDocumentLoad(false)

      goBack()
      notificationHelper(
        '',
        translateData.detailsUpdateSuccessfully,
        'success',
      )
    }
  }

  return (
    <View style={documentstyles.container}>
      <Header title={translateData.documentRegistration} />
      <ScrollView style={styles.main} showsVerticalScrollIndicator={false}>
        <View style={[styles.sub, { backgroundColor: colors.background }]}>
          <View style={[styles.spaceHorizantal]}>
            <TitleView
              title={translateData.documentVerify}
              subTitle={translateData.registerContent}
            />
            <View>
              {documentData?.data?.map(doc => {
                const picked = uploadedDocuments[doc.slug]
                return (
                  <View key={doc.id} style={{ marginVertical: 10 }}>
                    <Text style={documentstyles.docName}>{doc.name}</Text>

                    {picked?.uri ? (
                      <View>
                        <View style={{
                          width: '100%',
                          backgroundColor: appColors.white,
                          borderColor: appColors.border,
                          borderWidth: windowHeight(1),
                          borderRadius: windowHeight(5)
                        }}>
                          <View style={{
                            borderWidth: windowHeight(1.3),
                            width: '93%',
                            height: 100,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: windowHeight(3),
                            borderStyle: 'dotted',
                            borderColor: appColors.grayRound,
                            alignSelf: 'center',
                            marginTop: windowHeight(10)
                          }}>
                            <Image
                              source={{ uri: picked.uri }}
                              style={documentstyles.uri}
                            />
                          </View>


                          {picked?.status == 'approved' && (
                            <View style={{
                              backgroundColor: '#E9F7ED',
                              width: '93%',
                              height: windowHeight(35),
                              marginTop: windowHeight(19.3),
                              marginBottom: windowHeight(10),
                              borderRadius: windowHeight(5),
                              justifyContent: 'center',
                              alignContent: 'center',
                              alignSelf: 'center',
                              alignItems: 'center'
                            }}>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                <View style={{ paddingHorizontal: windowWidth(3), flexDirection: 'row', justifyContent: 'space-between' }}>
                                  <Text style={{
                                    color: appColors.price,
                                    fontSize: fontSizes.FONT3HALF
                                  }}>
                                    Verified
                                  </Text>
                                  <View style={{ marginHorizontal: windowWidth(1) }}>
                                    <Icons.Verified />
                                  </View>
                                </View>
                              </View>
                            </View>
                          )}


                          {picked?.status == 'pending' && (
                            <View style={{
                              backgroundColor: appColors.lightYellow,
                              width: '93%',
                              height: windowHeight(35),
                              marginTop: windowHeight(19.3),
                              marginBottom: windowHeight(10),
                              borderRadius: windowHeight(5),
                              justifyContent: 'center',
                              alignItems: 'center',
                              alignSelf: 'center'
                            }}>
                              <View style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                width: '93%',
                              }}>
                                <Text style={{
                                  color: appColors.completeColor,
                                  fontSize: fontSizes.FONT3HALF
                                }}>
                                  Pending
                                </Text>
                                <TouchableOpacity onPress={() => handleDocumentPick(doc.slug)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <Icons.edit color='#60A5FA' />
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}

                          {!picked?.status && (
                            <View style={{
                              backgroundColor: appColors.lightYellow,
                              width: '93%',
                              height: windowHeight(35),
                              marginTop: windowHeight(19.3),
                              marginBottom: windowHeight(10),
                              borderRadius: windowHeight(5),
                              justifyContent: 'center',
                              alignItems: 'center',
                              alignSelf: 'center'
                            }}>
                              <View style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                width: '93%',
                              }}>
                                <Text style={{
                                  color: appColors.completeColor,
                                  fontSize: fontSizes.FONT3HALF
                                }}>
                                  Pending
                                </Text>
                                <TouchableOpacity onPress={() => handleDocumentPick(doc.slug)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <Icons.edit color='#60A5FA' />
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}

                          {picked?.status == 'rejected' && (
                            <View style={{
                              backgroundColor: appColors.lightRed,
                              width: '93%',
                              height: windowHeight(35),
                              marginTop: windowHeight(19.3),
                              marginBottom: windowHeight(10), borderRadius: windowHeight(5),
                              justifyContent: 'center',
                              alignItems: 'center',
                              alignSelf: 'center'
                            }}>
                              <View style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                width: '93%',
                              }}>
                                <Text style={{
                                  color: appColors.red,
                                  fontSize: fontSizes.FONT3HALF
                                }}>
                                  Rejected
                                </Text>
                                <TouchableOpacity onPress={() => handleDocumentPick(doc.slug)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <Icons.edit color='#60A5FA' />
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}
                          {picked?.status == 'approved' && picked?.expired_at && (
                            <View style={{ marginBottom: windowHeight(10), paddingHorizontal: windowWidth(3), justifyContent: 'space-between', flexDirection: 'row' }}>
                              <Text style={{ color: appColors.primaryFont, fontFamily: appFonts.regular }}>Expire on</Text>
                              <Text style={{ color: appColors.primaryFont, fontFamily: appFonts.regular }}>  {picked?.expired_at ? new Date(picked.expired_at).toISOString().split('T')[0] : ''}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    ) : (
                      <TouchableOpacity onPress={() => handleDocumentPick(doc.slug)}>
                        <View style={{
                          height: windowHeight(110),
                          width: '100%',
                          backgroundColor: appColors.white,
                          borderColor: appColors.border,
                          borderWidth: windowHeight(1),
                          borderRadius: windowHeight(5)
                        }}>
                          <View style={{
                            borderWidth: windowHeight(1.3),
                            width: '93%',
                            height: 100,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: windowHeight(3),
                            borderStyle: 'dotted',
                            borderColor: appColors.grayRound,
                            alignSelf: 'center',
                            marginTop: windowHeight(10)
                          }}>
                            <View style={{ alignSelf: 'center', alignItems: 'center' }}>
                              <Text style={documentstyles.imageText}>
                                {translateData.SelectText} {doc.name} {translateData.ImageText}
                              </Text>
                              <Icons.Download color={appColors.secondaryFont} />
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    )}


                    {showWarning[doc.slug] && (
                      <Text style={documentstyles.fieldrequired}>
                        {`${doc.name} ${translateData.fieldrequired}`}
                      </Text>
                    )}
                  </View>
                )
              })}
            </View>
          </View>

          <View style={styles.buttonView}>
            <Button
              onPress={gotoDocument}
              title={translateData.update}
              backgroundColor={appColors.primary}
              color={appColors.white}
              loading={documentLoad}
            />
          </View>
        </View>
      </ScrollView >
    </View >
  )
}

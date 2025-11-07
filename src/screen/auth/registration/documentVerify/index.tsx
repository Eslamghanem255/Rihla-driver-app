import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, Platform } from 'react-native';
import DocumentPicker, { DocumentPickerResponse } from 'react-native-document-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import appColors from '../../../../theme/appColors';
import { ProgressBar } from '../component';
import { useNavigation, useTheme } from '@react-navigation/native';
import { Header, TitleView } from '../../component';
import renderDocumentUpload from './component';
import styles from '../../registration/documentVerify/styles';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../navigation/main/types';
import { useValues } from '../../../../utils/context';
import { Button } from '../../../../commonComponents';
import { useDispatch, useSelector } from 'react-redux';
import { documentGet } from '../../../../api/store/action/documentAction';
import { windowHeight } from '../../../../theme/appConstant';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

export function DocumentVerify() {
  const { navigate } = useNavigation<Navigation>();
  const dispatch = useDispatch();
  const { colors } = useTheme();
  const { textRtlStyle, setDocumentDetail, isDark } = useValues();
  const { documentData } = useSelector((state) => state.documents);
  const { translateData } = useSelector((state) => state.setting);
  const { selfDriver } = useSelector((state: any) => state.account)
  const [uploadedDocuments, setUploadedDocuments] = useState<Record<string, DocumentPickerResponse | null>>({});
  const [expiryDates, setExpiryDates] = useState<Record<string, Date | null>>({});

  const [showWarning, setShowWarning] = useState<Record<string, boolean>>({});
  const [showDatePicker, setShowDatePicker] = useState<{
    visible: boolean;
    slug: string | null;
  }>({ visible: false, slug: null });

  useEffect(() => {
    getDocument();
  }, []);

  const getDocument = () => {
    dispatch(documentGet());
  };

  const gotoDocument = () => {
    let warnings: Record<string, boolean> = {};
    let hasEmptyDocument = false;
    let hasMissingExpiryDate = false;

    documentData?.data?.forEach((doc) => {
      const isDocUploaded = uploadedDocuments[doc.slug];
      const requiresExpiryDate = doc.need_expired_date === 1;
      const expiryDateValue = expiryDates[doc.slug];

      // Check if document is uploaded
      if (!isDocUploaded) {
        warnings[doc.slug] = true;
        hasEmptyDocument = true;
      }

      // Check if expiry date is required but not provided
      if (isDocUploaded && requiresExpiryDate && !expiryDateValue) {
        warnings[doc.slug] = true;
        hasMissingExpiryDate = true;
      }
    });

    setShowWarning(warnings);

    if (hasEmptyDocument || hasMissingExpiryDate) {
      return;
    }

    const result = Object.keys(uploadedDocuments).reduce((acc, key) => {
      acc[key] = {
        file: uploadedDocuments[key],
        expiryDate: documentData?.data?.find(d => d.slug === key)?.need_expired_date === 1
          ? expiryDates[key] || null
          : null,
      };
      return acc;
    }, {} as Record<string, { file: DocumentPickerResponse | null; expiryDate: Date | null }>);

    setDocumentDetail(result);
    navigate('VehicleRegistration');
  };


  const handleDocumentUpload = async (documentType: string) => {
    try {
      const res = await DocumentPicker.pick({
        type: [DocumentPicker.types.images],
      });

      setUploadedDocuments((prevDocs) => ({
        ...prevDocs,
        [documentType]: res,
      }));

      setShowWarning((prevWarnings) => ({
        ...prevWarnings,
        [documentType]: false,
      }));
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        console.error('Document picker error:', err);
      }
    }
  };

  const onDateChange = (event, selectedDate) => {
    const currentSlug = showDatePicker.slug;

    if (event.type === 'set' && selectedDate && currentSlug) {
      const formattedDate = new Date(selectedDate).toISOString().split('T')[0];

      // Temporarily create the full updated state
      const updatedDates = {
        ...expiryDates,
        [currentSlug]: formattedDate,
      };

      setExpiryDates(updatedDates);

      // Log the entire state for debugging
      Object.entries(updatedDates).forEach(([slug, date]) => {
      });
    } else {
    }

    // Always hide the picker
    setShowDatePicker({ visible: false, slug: null });
  };



  const formatDate = (date: Date | null) => {
    if (!date) return 'Select Expiry Date';
    const d = new Date(date);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1)
      .toString()
      .padStart(2, '0')}/${d.getFullYear()}`;
  };

  const getValidDate = (value) => {
    const date = new Date(value);
    return isNaN(date.getTime()) ? new Date() : date;
  };


  return (
    <View style={{ flex: 1 }}>
      <Header backgroundColor={isDark ? colors.card : appColors.white} />
      <ProgressBar fill={2} />
      <ScrollView style={styles.main} showsVerticalScrollIndicator={false}>
        <View style={[styles.sub, { backgroundColor: colors.background }]}>
          <View style={styles.spaceHorizantal}>
            <TitleView
              title={translateData.documentVerify}
              subTitle={translateData.registerContent}
            />

            {documentData?.data?.map((doc) => (
              <View key={doc.id} style={styles.dateContainer}>
                {renderDocumentUpload(
                  uploadedDocuments,
                  handleDocumentUpload,
                  doc.slug,
                  `Upload ${doc.name}`
                )}


                {doc.need_expired_date === 1 && (
                  <>
                    <Text
                      style={[
                        styles.titleText,
                        {
                          marginTop: 10,
                          marginBottom: 4,
                          textAlign: textRtlStyle,
                          color: colors.text,
                        },
                      ]}
                    >
                      Expiry Date
                    </Text>

                    <TouchableOpacity
                      style={styles.inputBox}
                      onPress={() =>
                        setShowDatePicker({ visible: true, slug: doc.slug })
                      }
                    >
                      <Text style={{ color: colors.text }}>
                        {formatDate(expiryDates[doc.slug] || null)}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                {showWarning[doc.slug] && (
                  <Text
                    style={[
                      styles.titleText,
                      {
                        textAlign: textRtlStyle,
                        color: appColors.red,
                        marginTop: 5,
                      },
                    ]}
                  >
                    {uploadedDocuments[doc.slug] && doc.need_expired_date === 1 && !expiryDates[doc.slug]
                      ? 'Expiry date is required'
                      : `${doc.name} is required`}
                  </Text>
                )}
              </View>
            ))}
          </View>

          <View
            style={[styles.buttonView, { marginBottom: windowHeight(1.8) }]}
          >
            <Button
              onPress={gotoDocument}
              title={translateData.next}
              backgroundColor={appColors.primary}
              color={appColors.white}
            />
          </View>
        </View>
      </ScrollView>
      {showDatePicker.visible && showDatePicker.slug && (
        <DateTimePicker
          value={getValidDate(expiryDates[showDatePicker.slug])}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}

    </View>
  );
}

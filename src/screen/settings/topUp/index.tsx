import { View, Text, TextInput, FlatList, Image, TouchableOpacity } from 'react-native'
import React, { useState } from 'react'
import { Button, CustomRadioButton, Header } from '../../../commonComponents'
import styles from './styles'
import { useSelector } from 'react-redux'
import appColors from '../../../theme/appColors'
import { useValues } from '../../../utils/context'
import { useTheme } from '@react-navigation/native'
import { SkeletonAppPage } from '../appSettings/component'
import { windowHeight, windowWidth } from '../../../theme/appConstant'

export function TopUp() {

    const { translateData } = useSelector(state => state.setting)
    const { textRtlStyle, viewRtlStyle, isDark } = useValues()
    const { colors } = useTheme()
    const { zoneValue } = useSelector((state) => state.zoneUpdate);
    const [isLoading, setIsLoading] = useState(false);
    const { loading } = useSelector((state) => state.wallet);
    const { paymentMethodData } = useSelector(state => state.wallet)
    const [amount, setAmount] = useState();
    const [topupLoading, setTopuploading] = useState(false);
    const activePaymentMethods = paymentMethodData?.filter((method) => method?.status == true);
    const [selectedItem, setSelectedItem] = useState<number | null>(null);

    const paymentData = (index: number, name: any) => {
        setSelectedItem(index === selectedItem ? null : index);
        setSelectedPaymentMethod(index === selectedItem ? null : name);
    };

    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);



    const renderItem = ({ item, index }) => {
        return (
            <TouchableOpacity onPress={() => paymentData(index, item?.slug)} activeOpacity={0.7}>
                <View style={{ flexDirection: viewRtlStyle, justifyContent: 'space-between' }}>
                    <View
                        style={[
                            {
                                backgroundColor: appColors.white,
                                flexDirection: viewRtlStyle,
                                paddingVertical: windowHeight(1.1),
                                paddingHorizontal: windowWidth(4),
                            },
                        ]}
                    >
                        <TouchableOpacity style={{ flexDirection: viewRtlStyle, flex: 1 }} activeOpacity={1}>
                            <View style={styles.imageBg}>
                                <Image source={{ uri: item.image }} style={styles.paymentImage} />
                            </View>

                        </TouchableOpacity>
                        <View style={styles.mailInfo}>
                            <Text style={[styles.mail, { color: isDark ? appColors.white : appColors.black }]}>
                                {item.name}
                            </Text>
                        </View>
                    </View>
                    <CustomRadioButton selected={index === selectedItem} />

                </View>
                {index !== activePaymentMethods.length - 1 && (
                    <View style={{
                        borderBottomWidth: windowHeight(0.1),
                        borderColor: colors.border, marginHorizontal: windowWidth(4.5),
                        marginTop: windowHeight(1.2),
                        bottom: windowHeight(0.5)
                    }}
                    />
                )}
            </TouchableOpacity>
        )
    }

    return (
        <View style={styles.main}>
            <Header title={translateData.topupWallettttt} />
            <View style={styles.listView}>
                <Text style={[styles.amount, { textAlign: textRtlStyle }]}>
                    Amount
                </Text>

                <View style={styles.inputContainer}>
                    <View
                        style={[
                            styles.inputView,
                            {
                                backgroundColor: colors.card,
                                flexDirection: viewRtlStyle,
                                borderColor: colors.border,
                            },
                        ]}
                    >
                        <Text>{zoneValue.currency_symbol}</Text>
                        <TextInput
                            style={[
                                styles.textinput,
                                { backgroundColor: colors.card, color: colors.text },
                            ]}
                            placeholder={translateData.amount}
                            placeholderTextColor={
                                isDark ? appColors.darkText : appColors.secondaryFont
                            }
                            keyboardType="numeric"
                            value={amount}
                            onChangeText={(text) => setAmount(text)}
                        />
                    </View>
                    <Text
                        style={[
                            styles.title,
                            { color: colors.text, textAlign: textRtlStyle },
                        ]}
                    >
                        Select Method
                    </Text>

                    <View style={styles.button}>
                        <Button
                            backgroundColor={appColors.primary}
                            color={appColors.white}
                            // title={translateData.addTopupBalance}
                            margin={0}
                            loading={topupLoading} title={translateData.addBalance}
                        />
                    </View>
                    <View >
                        <View
                            style={[
                                styles.container,
                                { backgroundColor: colors.card, borderColor: colors.border },
                            ]}
                        >
                            {isLoading ? (
                                Array.from({ length: 4 }).map((_, index) => (
                                    <View style={{
                                        paddingHorizontal: windowHeight(12), paddingVertical: windowHeight(10), top: windowHeight(0), borderBottomWidth: windowHeight(0.3), marginHorizontal: windowHeight(4),
                                        borderColor: colors.border
                                    }}>
                                        <SkeletonAppPage />
                                    </View>
                                ))
                            ) : (
                                <FlatList
                                    data={activePaymentMethods.filter(item => item?.name.toLowerCase() !== 'cash')}
                                    renderItem={renderItem}
                                    keyExtractor={(item) => item.id}
                                    scrollEnabled={true}
                                    showsVerticalScrollIndicator={false}
                                />
                            )}
                        </View>
                    </View>
                </View>
            </View>
        </View>
    )
}


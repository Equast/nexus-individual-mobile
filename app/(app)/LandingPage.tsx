import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    SafeAreaView,
    ScrollView,
    BackHandler
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AuthCustomFooter from '../custom_components/AuthCustomFooter';
import CustomBackground from "@/app/custom_components/CustomBackground";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system'; // already present in RecordPage
import { downloadAndValidatePDF } from '@/utils/pdfUtils';

export default function LandingPage() {
    const inputs = useRef<Array<TextInput | null>>([]);
    const router = useRouter();
    const [greeting, setGreeting] = useState('Good Morning');
    const username = 'RiNet';

    const syncDocumentCacheToLocal = async () => {
        try {
            const firebaseId = await AsyncStorage.getItem('firebaseId');
            if (!firebaseId) return;

            const cacheKey = `documentCache_${firebaseId}`;
            const cachedData = await AsyncStorage.getItem(cacheKey);
            if (!cachedData) return;

            const parsed = JSON.parse(cachedData);
            const updatedDocs = [];

            for (const doc of parsed.documents) {
                const localPath = doc.localPath;
                if (!localPath) {
                    console.warn(`⚠️ Skipping doc without localPath: ${doc._id}`);
                    continue;
                }

                const fileInfo = await FileSystem.getInfoAsync(localPath);
                let isValid = fileInfo.exists;

                if (!isValid) {
                    console.log(`⚠️ Local file missing, cannot re-download because fileUrl is not cached: ${localPath}`);
                }

                updatedDocs.push({ ...doc, ...(isValid ? { localPath } : {}) });
            }


            await AsyncStorage.setItem(cacheKey, JSON.stringify({
                ...parsed,
                documents: updatedDocs,
                lastSynced: new Date().toISOString(),
            }));

            console.log('📦 Documents synced locally in LandingPage');
        } catch (err) {
            console.error('❌ LandingPage Sync Error:', err);
        }
    };



    const logAsyncStorageContents = async () => {
        try {
            const allKeys = await AsyncStorage.getAllKeys();
            const allItems = await AsyncStorage.multiGet(allKeys);

            console.log('📦 AsyncStorage Contents:');
            allItems.forEach(([key, value]) => {
                console.log(`🔑 ${key}:`, value);
            });
        } catch (error) {
            console.error('❌ Error reading AsyncStorage:', error);
        }
    };
    useEffect(() => {
        logAsyncStorageContents();
        syncDocumentCacheToLocal(); // 👈 added
    }, []);


    useFocusEffect(() => {
        const onBackPress = () => true; // Block hardware back
        BackHandler.addEventListener('hardwareBackPress', onBackPress);
        return () => BackHandler.removeEventListener('hardwareBackPress', onBackPress);
    });

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting('Good Morning');
        else if (hour < 17) setGreeting('Good Afternoon');
        else setGreeting('Good Evening');
    }, []);

    return (
        <SafeAreaView className="flex-1 bg-[#04090e]">
            {/* Header */}
            <CustomBackground containerHeight={200} direction="row" gap={20}>
                <View className="flex-row items-center mt-2 px-8">
                    <View className="relative justify-center items-center">
                        <View className="w-24 h-24 rounded-full bg-white overflow-hidden justify-center items-center">
                            <Image
                                source={require('../../assets/images/signup_profile_icon.png')}
                                className="w-full h-full"
                                resizeMode="cover"
                            />
                        </View>
                        <View className="absolute -top-1 -right-1 bg-white p-1 rounded-full">
                            <Image
                                source={require('../../assets/images/signup_verified_icon.png')}
                                className="w-5 h-5"
                                resizeMode="contain"
                            />
                        </View>
                    </View>
                    <View className="ml-8 flex-1">
                        <Text className="text-white text-xl" numberOfLines={1} ellipsizeMode="tail">
                            <Text className="font-extralight text-2xl">{greeting}, </Text>
                            <Text className="font-extrabold text-3xl">{username}</Text>
                        </Text>
                    </View>
                </View>
            </CustomBackground>

            {/* Main Body + Footer */}
            <View className="flex-1 bg-gray-300">
                {/* Scrollable Content */}
                <View className="flex-1">
                    <ScrollView
                        contentContainerStyle={{ paddingBottom: 90 }}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        <View className="items-start flex-col px-6 gap-6 pt-6 justify-center pb-6">
                            <View className="flex justify-center items-center px-6 bg-white h-44 w-full rounded-2xl" />

                            <View className="flex justify-center items-center h-96 w-full rounded-2xl p-0">
                                <View className="flex-row flex-wrap w-full p-0">
                                    {/* Box 1 */}
                                    <View className="w-2/5 h-1/2 justify-center items-center">
                                        <CustomBackground style={{ borderRadius: 20 }}>
                                            <TouchableOpacity className="w-full h-full rounded-xl justify-center items-center px-6">
                                                <Image
                                                    source={require('../../assets/images/landing_appoint_icon.png')}
                                                    style={{ width: 60, height: 60, marginBottom: 8 }}
                                                    resizeMode="contain"
                                                />
                                                <Text className="text-center text-white">Book Appointment</Text>
                                            </TouchableOpacity>
                                        </CustomBackground>
                                    </View>

                                    {/* Box 2 */}
                                    <View className="w-3/5 h-1/2 justify-center items-center pl-2">
                                        <CustomBackground style={{ borderRadius: 20 }}>
                                            <TouchableOpacity className="w-full h-full rounded-xl justify-center items-center flex-row px-12">
                                                <Image
                                                    source={require('../../assets/images/landing_file_icon.png')}
                                                    style={{ width: 60, height: 60, marginBottom: 8 }}
                                                    resizeMode="contain"
                                                />
                                                <Text className="text-center text-white">View your prescriptions at ease</Text>
                                            </TouchableOpacity>
                                        </CustomBackground>
                                    </View>

                                    {/* Box 3 */}
                                    <View className="w-3/5 h-1/2 justify-center items-center pt-2">
                                        <CustomBackground style={{ borderRadius: 20 }}>
                                            <TouchableOpacity className="w-full h-full rounded-xl justify-center items-center px-6">
                                                <Image
                                                    source={require('../../assets/images/landing_clinic_icon.png')}
                                                    style={{ width: 60, height: 60, marginBottom: 8 }}
                                                    resizeMode="contain"
                                                />
                                                <Text className="text-center text-white">Browse the satisfactory clinics swiftly</Text>
                                            </TouchableOpacity>
                                        </CustomBackground>
                                    </View>

                                    {/* Box 4 */}
                                    <View className="w-2/5 h-1/2 justify-center items-center pl-2 pt-2">
                                        <CustomBackground style={{ borderRadius: 20 }}>
                                            <TouchableOpacity className="w-full h-full rounded-xl justify-center items-center px-6">
                                                <Image
                                                    source={require('../../assets/images/landing_med_icon.png')}
                                                    style={{ width: 60, height: 60, marginBottom: 8 }}
                                                    resizeMode="contain"
                                                />
                                                <Text className="text-center text-white">Browse Pharmacy Stores</Text>
                                            </TouchableOpacity>
                                        </CustomBackground>
                                    </View>
                                </View>
                            </View>

                            <View className="flex justify-center items-center px-6 bg-amber-400 h-52 w-full rounded-2xl" />
                            <View className="flex justify-center items-center px-6 bg-amber-400 h-52 w-full rounded-2xl" />
                        </View>
                    </ScrollView>
                </View>

                {/* Bottom Fixed Navbar */}
                <View className="w-full absolute bottom-0 left-0 right-0">
                    <CustomBackground containerHeight={70} direction="row" gap={20} style={{ borderRadius: 0 }}>
                        <View className="flex-row justify-around items-center w-full">
                            <TouchableOpacity onPress={() => router.push('/RecordPage')}>
                                <Image
                                    source={require('../../assets/images/navbar_folder_icon.png')}
                                    className="w-12 h-12"
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                            <TouchableOpacity>
                                <Image
                                    source={require('../../assets/images/navbar_qrcode_icon.png')}
                                    className="w-12 h-12"
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => router.push('/ProfilePage')}>
                                <Image
                                    source={require('../../assets/images/navbar_profile_icon.png')}
                                    className="w-12 h-12"
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                        </View>
                    </CustomBackground>
                </View>
            </View>
        </SafeAreaView>
    );
}



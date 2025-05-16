import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    SafeAreaView,
    KeyboardAvoidingView,
    ScrollView,
    Platform,
    Alert,
    AppState
} from 'react-native';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import api from '../../utils/api';
import {getAuth, onAuthStateChanged} from "@firebase/auth";
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import CustomBackground from "@/app/custom_components/CustomBackground";
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogBox } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { downloadAndValidatePDF } from '@/utils/pdfUtils';
import { Animated, Easing } from 'react-native';

LogBox.ignoreAllLogs(true);

interface DocumentType {
    type: 'Prescription' | 'Lab Report' | 'Radiograph';
    fileUrl: string;
    uploadDate: string;
    hospitalId:string,
    doctorId:string,
    metadata: {
        diagnosis: string;
        department: string;
    };
    localPath?: string; // 👈 ADD THIS LINE
}



export default function RecordPage() {
    const inputs = useRef<Array<TextInput | null>>([]);
    const router = useRouter();
    const [greeting, setGreeting] = useState('Good Morning');
    const username = 'RiNet';
    // const [documents, setDocuments] = useState<DocumentType[]>([]);
    const [documents, setDocuments] = useState<DocumentType[]>([]);
    const firebaseIdRef = useRef<string | null>(null);
    const hasSyncedOnce = useRef(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const rotation = useRef(new Animated.Value(0)).current;
    const rotationLoopRef = useRef<Animated.CompositeAnimation | null>(null);


    const startRotation = () => {
        rotation.setValue(0); // reset to 0 each time
        rotationLoopRef.current = Animated.loop(
            Animated.timing(rotation, {
                toValue: 1,
                duration: 1000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        );
        rotationLoopRef.current.start();
    };

    const stopRotation = () => {
        rotationLoopRef.current?.stop(); // ✅ safely stops the loop
    };

    const handleRefresh = async () => {
        try {
            setIsRefreshing(true);
            startRotation();
            await fetchAndRefreshDocuments();
        } catch (e) {
            console.error('Refresh failed:', e);
        } finally {
            stopRotation();
            setIsRefreshing(false);
        }
    };



    const fetchAndRefreshDocuments = async () => {
        try {
            const firebaseId = firebaseIdRef.current || (await AsyncStorage.getItem('firebaseId'));
            if (!firebaseId) return;

            firebaseIdRef.current = firebaseId;
            const response = await api.get(`/document-pull/${firebaseId}/All`);
            const docs = response.data.documents;
            const updatedDocs = [];

            for (const doc of docs) {
                const fullFilename = doc.fileUrl.split('/').pop();
                const cleanFileName = fullFilename?.split('?')[0];
                if (!cleanFileName) continue;

                const localPath = `${FileSystem.documentDirectory}${cleanFileName}`;
                const fileInfo = await FileSystem.getInfoAsync(localPath);

                let isValid = fileInfo.exists;

                if (!isValid) {
                    console.log(`⬇️ Downloading and validating: ${cleanFileName}`);
                    isValid = await downloadAndValidatePDF(doc.fileUrl, localPath);
                }

                updatedDocs.push({ ...doc, ...(isValid ? { localPath } : {}) });
            }


            await AsyncStorage.setItem(
                `documentCache_${firebaseId}`,
                JSON.stringify({ documents: updatedDocs, timestamp: Date.now() })
            );

            console.log('📦 RecordPage: Validated cache updated');
            setDocuments(updatedDocs);
        } catch (err) {
            console.error('❌ RecordPage Sync Error:', err);
        }
    };


    // const fetchAndRefreshDocuments = async () => {
    //     try {
    //         const firebaseId = firebaseIdRef.current || (await AsyncStorage.getItem('firebaseId'));
    //         if (!firebaseId) return;
    //
    //         firebaseIdRef.current = firebaseId;
    //         const response = await api.get(`/document-pull/${firebaseId}/All`);
    //         const documents = response.data.documents;
    //
    //         await AsyncStorage.setItem(
    //             `documentCache_${firebaseId}`,
    //             JSON.stringify({ documents, timestamp: Date.now() })
    //         );
    //
    //         console.log('🔄 Cache refreshed from API');
    //         setDocuments(documents);
    //
    //         const topDocs = [...documents]
    //             .sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime())
    //             .slice(0, 3);
    //
    //         for (const doc of topDocs) {
    //             const filename = doc.fileUrl.split('/').pop();
    //             if (!filename) continue;
    //
    //             const localPath = `${FileSystem.documentDirectory}${filename}`;
    //             const fileInfo = await FileSystem.getInfoAsync(localPath);
    //
    //             if (!fileInfo.exists) {
    //                 console.log(`⬇️ Downloading PDF: ${filename}`);
    //                 await FileSystem.downloadAsync(doc.fileUrl, localPath);
    //             }
    //         }
    //     } catch (err) {
    //         console.error('❌ API refresh failed:', err);
    //     }
    // };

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
    }, []);


    useEffect(() => {
        const loadFromCache = async () => {
            const firebaseId = await AsyncStorage.getItem('firebaseId');
            if (!firebaseId) return;

            firebaseIdRef.current = firebaseId;

            const cache = await AsyncStorage.getItem(`documentCache_${firebaseId}`);
            if (cache) {
                const cachedData = JSON.parse(cache);
                if (cachedData?.documents?.length > 0) {
                    setDocuments(cachedData.documents);
                    console.log('📦 Loaded documents from AsyncStorage');
                    return; // ✅ Exit early if cache exists
                }
            }

            // ❗ No cache or empty cache — force API fetch now
            console.warn('⚠️ No cache found, forcing API fetch');
            fetchAndRefreshDocuments();
        };

        loadFromCache();
    }, []);


    useEffect(() => {
        const handleAppState = (state: string) => {
            if (state === 'active' && !hasSyncedOnce.current) {
                hasSyncedOnce.current = true;
                fetchAndRefreshDocuments(); // ✅ uses shared function
            }
        };

        const sub = AppState.addEventListener('change', handleAppState);

        const interval = setInterval(() => {
            fetchAndRefreshDocuments(); // ✅ consistent, single instance
        }, 15 * 60 * 1000); // every 15 min

        return () => {
            sub.remove();
            clearInterval(interval);
        };
    }, []);


    // useEffect(() => {
    //     const fetchAndRefreshDocuments = async () => {
    //         try {
    //             const firebaseId = firebaseIdRef.current || (await AsyncStorage.getItem('firebaseId'));
    //             if (!firebaseId) return;
    //
    //             firebaseIdRef.current = firebaseId;
    //             const response = await api.get(`/document-pull/${firebaseId}/All`);
    //             const documents = response.data.documents;
    //
    //             await AsyncStorage.setItem(
    //                 `documentCache_${firebaseId}`,
    //                 JSON.stringify({ documents, timestamp: Date.now() })
    //             );
    //
    //             console.log('🔄 Cache refreshed from API');
    //
    //             // Optional: Update state with new docs too
    //             setDocuments(documents);
    //
    //             // Pre-cache top 3 PDFs
    //             const topDocs = [...documents]
    //                 .sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime())
    //                 .slice(0, 3);
    //
    //             for (const doc of topDocs) {
    //                 const filename = doc.fileUrl.split('/').pop();
    //                 if (!filename) continue;
    //
    //                 const localPath = `${FileSystem.documentDirectory}${filename}`;
    //                 const fileInfo = await FileSystem.getInfoAsync(localPath);
    //
    //                 if (!fileInfo.exists) {
    //                     console.log(`⬇️ Downloading PDF: ${filename}`);
    //                     await FileSystem.downloadAsync(doc.fileUrl, localPath);
    //                 }
    //             }
    //         } catch (err) {
    //             console.error('❌ API refresh failed:', err);
    //         }
    //     };
    //
    //     const handleAppState = (state: string) => {
    //         if (state === 'active' && !hasSyncedOnce.current) {
    //             hasSyncedOnce.current = true;
    //             fetchAndRefreshDocuments();
    //         }
    //     };
    //
    //     const sub = AppState.addEventListener('change', handleAppState);
    //
    //     const interval = setInterval(fetchAndRefreshDocuments, 15 * 60 * 1000); // every 15 min
    //
    //     return () => {
    //         sub.remove();
    //         clearInterval(interval);
    //     };
    // }, []);






    const getBoxColor = (type: string) => {
        switch (type) {
            case 'Prescription':
                return 'bg-red-300';
            case 'Lab_Report':
                return 'bg-blue-300';
            case 'Radiograph':
                return 'bg-green-300';
            default:
                return 'bg-gray-200';
        }
    };

    const formatDate = (isoDate: string) => {
        const date = new Date(isoDate);
        return `${date.getDate().toString().padStart(2, '0')}/${
            (date.getMonth() + 1).toString().padStart(2, '0')
        }/${date.getFullYear()}`;
    };

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting('Good Morning');
        else if (hour < 17) setGreeting('Good Afternoon');
        else setGreeting('Good Evening');
    }, []);

    const handlePickDocument = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/pdf', // or '*/*' if you want all types
                copyToCacheDirectory: true,
                multiple: false,
            });

            if (result.canceled || !result.assets?.length) {
                console.log('User canceled document picker');
                return;
            }

            const file = result.assets[0];
            console.log('Document selected:', file);

            // ✅ Navigate to UploadDocViewerPage with params
            router.push({
                pathname: '/UploadDocViewerPage',
                params: {
                    uri: encodeURIComponent(file.uri),
                    name: file.name,
                },
            });

        } catch (error) {
            console.error('Document Picker Error:', error);
            Alert.alert('Error', 'Failed to pick a document');
        }
    };
    return (
        <SafeAreaView className="flex-1 bg-[#04090e]">
            {/* Fixed Header */}
            <AuthCustomHeader
                title="View Medical Records"
                subtitle="Your records are securely stored"
            />

            {/* Scrollable Body */}
            <View className="flex-1 bg-gray-300 relative">
                <ScrollView
                    contentContainerStyle={{flexGrow: 1}}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View className="items-start flex-col px-6 gap-6  pt-6 justify-center pb-28">
                        <View className="flex justify-center items-center px-6 bg-white h-96 w-full rounded-2xl">
                            {/* Row 1 */}
                            <View className="flex-1 w-full justify-center  border-b-[1px] border-b-gray-400 px-4">
                                <View className="flex-row items-center justify-between w-full">
                                    {/* Left Rectangle with Image */}
                                    <View className="w-40 h-20 bg-[#cbe5ae] rounded-[20px] items-center justify-center">
                                        <Image
                                            source={require('@/assets/images/record_prescription_icon.png')}
                                            style={{ width: 34, height: 34 }}
                                            resizeMode="contain"
                                        />
                                    </View>

                                    {/* Right-aligned Text */}
                                    <Text className="text-right text-gray-800 text-base font-medium">
                                        Prescription
                                    </Text>
                                </View>
                            </View>


                            {/* Row 2 */}
                            <View className="flex-1 w-full justify-center  border-b-[1px] border-b-gray-400 px-4">
                                <View className="flex-row items-center justify-between w-full">
                                    {/* Left Rectangle with Image */}
                                    <View className="w-40 h-20 bg-[#bbe0ec] rounded-[20px] items-center justify-center">
                                        <Image
                                            source={require('@/assets/images/record_prescription_icon.png')}
                                            style={{ width: 34, height: 34 }}
                                            resizeMode="contain"
                                        />
                                    </View>

                                    {/* Right-aligned Text */}
                                    <Text className="text-right text-gray-800 text-base font-medium">
                                       Lab Report
                                    </Text>
                                </View>
                            </View>

                            {/* Row 3 */}
                            <View className="flex-1 w-full justify-center px-4">
                                <View className="flex-row items-center justify-between w-full">
                                    {/* Left Rectangle with Image */}
                                    <View className="w-40 h-20 bg-[#e4a48b] rounded-[20px] items-center justify-center">
                                        <Image
                                            source={require('@/assets/images/record_prescription_icon.png')}
                                            style={{ width: 34, height: 34 }}
                                            resizeMode="contain"
                                        />
                                    </View>

                                    {/* Right-aligned Text */}
                                    <Text className="text-right text-gray-800 text-base font-medium">
                                        Radiograph
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View className="flex-1 w-full bg-white rounded-2xl">
                            {/* Header: Recent Title */}
                            <View className="h-[80px] flex-row justify-between items-center px-4 rounded-2xl border-b border-b-gray-400">
                                <Text className="text-4xl text-left text-black">Recent</Text>

                                <TouchableOpacity onPress={handleRefresh} activeOpacity={0.6}>
                                    <Animated.Image
                                        source={require('@/assets/images/refresh_icon.png')}
                                        style={{
                                            width: 30,
                                            height: 30,
                                            marginRight:5,
                                            opacity: isRefreshing ? 1 : 0.6,
                                            transform: [{
                                                rotate: rotation.interpolate({
                                                    inputRange: [0, 1],
                                                    outputRange: ['0deg', '360deg']
                                                })
                                            }]
                                        }}
                                        resizeMode="contain"
                                    />
                                </TouchableOpacity>
                            </View>


                            {/* Recent List Section - This is where you link the API*/}
                            {/* Recent List Section */}
                            <View className="flex-1 rounded-b-2xl overflow-hidden pt-4">
                                <View className="w-full px-2 pt-2">
                                    {documents.length === 0 ? (
                                        <View className="items-center justify-center py-6">
                                            <Text className="text-gray-500 text-base font-medium">
                                                No Record in Recent
                                            </Text>
                                        </View>
                                    ) : (
                                        [...documents]
                                            .sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime())
                                            .slice(0, 3) // ✅ Limit to 3 most recent
                                            .map((doc, index) => (
                                                <TouchableOpacity
                                                    key={index}
                                                    className={`flex-row items-center py-2 justify-between w-full mb-3 px-2 pr-8 rounded-xl ${getBoxColor(doc.type)}`}
                                                    onPress={() => {
                                                        const path = doc.localPath || doc.fileUrl;
                                                        router.push({
                                                            pathname: '/(app)/AllDetailsViewerPage',
                                                            params: {
                                                                uri: encodeURIComponent(path),
                                                                name: encodeURIComponent(doc.metadata.diagnosis),
                                                                type: encodeURIComponent(doc.type),
                                                                diagnosis: encodeURIComponent(doc.metadata.diagnosis),
                                                                department: encodeURIComponent(doc.metadata.department),
                                                                date: encodeURIComponent(doc.uploadDate),
                                                                hospitalId: encodeURIComponent(doc.hospitalId),
                                                                doctorId: encodeURIComponent(doc.doctorId),
                                                            },
                                                        });
                                                    }}


                                                >
                                                    <View className="w-20 h-20 bg-white rounded-[90px] items-center justify-center">
                                                        <Image
                                                            source={require('@/assets/images/record_prescription_icon.png')}
                                                            style={{ width: 34, height: 34 }}
                                                            resizeMode="contain"
                                                        />
                                                    </View>

                                                    <View className="flex-1 pl-4">
                                                        <Text className="text-xl font-semibold text-gray-800">
                                                            {doc.type.replace(/_/g, ' ')}
                                                        </Text>
                                                        <Text className="text-sm text-gray-700">{doc.metadata.diagnosis}</Text>
                                                        <Text className="text-sm text-gray-700">{doc.metadata.department}</Text>
                                                        <Text className="text-xs font-light text-black">{new Date(doc.uploadDate).toLocaleDateString('en-GB', {
                                                            day: 'numeric',
                                                            month: 'long',
                                                            year: 'numeric',
                                                        })}</Text>
                                                    </View>
                                                </TouchableOpacity>
                                            ))
                                    )}
                                </View>
                            </View>


                        </View>
                    </View>
                </ScrollView>

                {/* 🧭 Floating Navbar with CustomBackground */}
                <View className="w-full absolute bottom-0 left-0 right-0">
                    <CustomBackground
                        containerHeight={70} direction="row" gap={20} style={{ borderRadius: 0 }}
                    >
                        <View className="flex-row justify-around items-center w-full">
                            <TouchableOpacity
                                onPress={() => {
                                    router.push('/MedicalRecordHistoryPage');
                                }}
                            >
                                <Image
                                    source={require('../../assets/images/navbar_history_icon.png')}
                                    className="w-12 h-12"
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handlePickDocument}>
                                <Image
                                    source={require('../../assets/images/navbar_upload_icon.png')}
                                    className="w-12 h-12"
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => {
                                    router.push('/LandingPage');
                                }}
                            >
                                <Image
                                    source={require('../../assets/images/navbar_home_icon.png')}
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
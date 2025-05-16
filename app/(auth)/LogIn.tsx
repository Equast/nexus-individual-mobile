import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    SafeAreaView,
    KeyboardAvoidingView,
    ScrollView,
    Alert,
    Platform
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AuthCustomFooter from '../custom_components/AuthCustomFooter';
import { loginWithEmail } from '@/firebase/auth'; // ✅ Your login method
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import api from '../../utils/api';

type DocumentType = {
    _id: string;
    type: string;
    fileUrl: string;
    uploadDate: string;
    hospitalId: string;
    doctorId: string;
    metadata: {
        diagnosis: string;
        department: string;
    };
};


export default function AadhaarVerify() {
    const [aadhaar, setAadhaar] = useState('');
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);


    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Missing Fields', 'Please enter both email and password');
            return;
        }

        try {
            setLoading(true);
            const user = await loginWithEmail(email, password);
            console.log('✅ Login success:', user.uid);

            await AsyncStorage.setItem('firebaseId', user.uid);
            console.log('🔐 firebaseId stored in AsyncStorage');

            // ✅ Immediately route to dashboard
            router.replace('/(app)');

            // ✅ Background sync: metadata + top 3 PDFs
            const response = await api.get(`/document-pull/${user.uid}/All`);
            const documents = response.data.documents;

            const cacheableDocs = (documents as DocumentType[]).map((doc) => {
                const cleanFileName = doc.fileUrl.split('/').pop()?.split('?')[0];
                const localPath = `${FileSystem.documentDirectory}${cleanFileName}`;
                return {
                    _id: doc._id,
                    type: doc.type,
                    uploadDate: doc.uploadDate,
                    hospitalId: doc.hospitalId,
                    doctorId: doc.doctorId,
                    metadata: doc.metadata,
                    localPath,
                };
            });

            await AsyncStorage.setItem(
                `documentCache_${user.uid}`,
                JSON.stringify({ documents: cacheableDocs, timestamp: Date.now() })
            );

            const topDocs = [...documents]
                .sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime())
                .slice(0, 3);

            for (const doc of topDocs) {
                const cleanFileName = doc.fileUrl.split('/').pop()?.split('?')[0];
                if (!cleanFileName) continue;

                const localPath = `${FileSystem.documentDirectory}${cleanFileName}`;
                const fileInfo = await FileSystem.getInfoAsync(localPath);

                if (!fileInfo.exists) {
                    console.log(`⬇️ Downloading PDF: ${cleanFileName}`);
                    await FileSystem.downloadAsync(doc.fileUrl, localPath);
                } else {
                    console.log(`📁 PDF already cached: ${cleanFileName}`);
                }
            }

            console.log('✅ Background caching complete');
        } catch (err: any) {
            console.error('❌ Login or caching failed:', err.message);
            Alert.alert('Login Failed', err.message);
        } finally {
            setLoading(false);
        }
    };





    function formatAadhaarInput(text: string): string {
        const digits = text.replace(/\D/g, '').slice(0, 12);
        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1  '); // 2 EM SPACES (U+2003)
        return formatted.trim();
    }

    return (
        <SafeAreaView className="flex-1 bg-[#04090e]">
            {/* Main vertical layout */}
            <View className="flex-1">
                {/* Scrollable + keyboard-aware area */}
                <KeyboardAvoidingView
                    className="flex-1"
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
                >
                    <ScrollView
                        contentContainerStyle={{ flexGrow: 1 }}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Header */}
                        <AuthCustomHeader
                            title="Log in to Your Account"
                            subtitle="Lightning-fast access to your healthverse"
                        />

                        {/* Form content */}
                        <View className="flex-1 bg-white justify-center items-center px-6 pt-6 pb-12">
                            {/* Aadhaar logo */}
                            <View className="w-36 h-36 bg-white rounded-2xl shadow-md items-center justify-center mb-6">
                                <Image
                                    source={require('../../assets/images/edenx_icon.png')}
                                    className="w-24 h-24"
                                    resizeMode="contain"
                                />
                            </View>

                            {/* Input with floating label  add placeholder "Email Address" and "Password"*/}
                            {/* Email Address Input */}
                            <View className="w-full mt-6 relative">
                                <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                    Email Address
                                </Text>
                                <TextInput
                                    className="w-full h-[60px] text-xl  text-gray-800 bg-white pt-4 pb-2 px-4 rounded-2xl border-4 border-gray-300 tracking-[0.1em]"
                                    placeholder=""
                                    placeholderTextColor="#A0A0A0"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={email}
                                    onChangeText={setEmail}
                                />
                            </View>

                            {/* Password Input */}
                            <View className="w-full mt-6 relative">
                                <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                    Password
                                </Text>
                                <TextInput
                                    className="w-full h-[60px] text-xl  text-gray-800 bg-white pt-4 pb-2 px-4 rounded-2xl border-4 border-gray-300 tracking-[0.1em]"
                                    placeholder=""
                                    placeholderTextColor="#A0A0A0"
                                    secureTextEntry
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={password}
                                    onChangeText={setPassword}
                                />
                            </View>



                            {/* Confirm Button */}
                            <TouchableOpacity
                                className={`mt-4 w-full py-4 rounded-2xl items-center ${loading ? 'bg-gray-400' : 'bg-blue-600'}`}
                                onPress={handleLogin}
                                disabled={loading}
                            >
                                <Text className="text-white font-semibold text-lg">
                                    {loading ? 'Logging in...' : 'Log In'}
                                </Text>
                            </TouchableOpacity>

                            {/* Login prompt */}
                            <View className="mt-4 flex-row">
                                <TouchableOpacity onPress={() => router.push('/LogIn')}>
                                    <Text className="text-blue-600 font-medium">Forgot Credentials?    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => router.push('/AadhaarVerify')}>
                                    <Text className="text-blue-600 font-medium">Don't have an account?</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>

                {/* Footer outside of scroll/keyboard */}
                <AuthCustomFooter />
            </View>
        </SafeAreaView>
    );
}



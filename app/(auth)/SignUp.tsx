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
    Alert
} from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { registerWithEmail } from '@/firebase/auth';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AuthCustomFooter from '../custom_components/AuthCustomFooter';
import AsyncStorage from '@react-native-async-storage/async-storage'; // ✅ Add this import

const useNavigation = require('@react-navigation/native').useNavigation;

export default function SignUp() {
    const [aadhaar, setAadhaar] = useState('');
    const [email, setEmail] = useState('');
    const router = useRouter();
    const navigation = useNavigation();
    const [password, setPassword] = useState('');

    // 🔒 Block back navigation
    useEffect(() => {
        const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
            e.preventDefault();
            Alert.alert('Hold on!', 'You cannot go back from this step.');
        });
        return unsubscribe;
    }, [navigation]);

    // ✅ Log AsyncStorage contents on page load
    useEffect(() => {
        const logAsyncStorageContents = async () => {
            const keys = await AsyncStorage.getAllKeys();
            const entries = await AsyncStorage.multiGet(keys);
            console.log('📦 AsyncStorage Contents on SignUp:');
            entries.forEach(([key, value]) => {
                console.log(`🔑 ${key}: ${value}`);
            });
        };
        logAsyncStorageContents();
    }, []);

    const handleRegister = async () => {
        try {
            if (!email || !password) {
                Alert.alert('Missing Fields', 'Please enter both email and password.');
                return;
            }

            // 1. Register with Firebase
            const user = await registerWithEmail(email, password);

            if (!user?.uid) {
                throw new Error('Registration failed. No user returned.');
            }

            // 2. Save email in AsyncStorage
            // 2. Save email + reset login flag in AsyncStorage
            await AsyncStorage.multiSet([
                ['email', email],
                ['isLoggedIn', 'false'] // ✅ Only becomes true after UploadImage push
            ]);
            console.log('✅ Email saved to AsyncStorage:', email);

            // 3. Log AsyncStorage contents
            const keys = await AsyncStorage.getAllKeys();
            const entries = await AsyncStorage.multiGet(keys);
            console.log('📦 AsyncStorage Contents before Create Profile:');
            entries.forEach(([key, value]) => {
                console.log(`🔑 ${key}: ${value}`);
            });

            // 4. Navigate to LogIn page
            router.push('/CreateProfile');

        } catch (err: any) {
            console.error('❌ Firebase Signup Error:', err.message);
            Alert.alert('Signup Failed', err.message || 'An error occurred during signup.');
        }
    };


    function formatAadhaarInput(text: string): string {
        const digits = text.replace(/\D/g, '').slice(0, 12);
        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1  ');
        return formatted.trim();
    }

    return (
        <SafeAreaView className="flex-1 bg-[#04090e]">
            <View className="flex-1">
                <KeyboardAvoidingView
                    className="flex-1"
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
                >
                    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
                        <AuthCustomHeader
                            title="Create Your Account"
                            subtitle="Make logging in easier and quicker."
                        />

                        <View className="flex-1 bg-white items-center px-6 pt-6 pb-12 justify-center">
                            <View className="w-36 h-36 bg-white rounded-2xl shadow-md items-center justify-center mb-6 relative">
                                <Image
                                    source={require('../../assets/images/signup_profile_icon.png')}
                                    className="w-24 h-24"
                                    resizeMode="contain"
                                />
                                <Image
                                    source={require('../../assets/images/signup_verified_icon.png')}
                                    className="w-12 h-12 absolute top-0 right-0 -mt-2 -mr-2"
                                    resizeMode="contain"
                                />
                            </View>

                            {/* Email Field */}
                            <View className="w-full mt-6 relative">
                                <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                    Email Address
                                </Text>
                                <TextInput
                                    className="w-full h-[60px] text-xl text-gray-800 bg-white pt-4 pb-2 px-4 rounded-2xl border-4 border-gray-300 tracking-[0.1em]"
                                    placeholder="example@email.com"
                                    placeholderTextColor="#A0A0A0"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={email}
                                    onChangeText={setEmail}
                                />
                            </View>

                            {/* Password Field */}
                            <View className="w-full mt-6 relative">
                                <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                    Password
                                </Text>
                                <TextInput
                                    className="w-full h-[60px] text-xl text-gray-800 bg-white pt-4 pb-2 px-4 rounded-2xl border-4 border-gray-300 tracking-[0.1em]"
                                    placeholder="Enter password"
                                    placeholderTextColor="#A0A0A0"
                                    secureTextEntry
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={password}                   // ✅ This binds the input
                                    onChangeText={setPassword}         // ✅ This updates your state
                                />
                            </View>

                            {/* Confirm Button */}
                            <TouchableOpacity
                                className="mt-6 w-full bg-blue-600 py-4 rounded-2xl items-center"
                                onPress={handleRegister}
                            >
                                <Text className="text-white font-semibold text-lg">Register</Text>
                            </TouchableOpacity>

                            <View className="mt-4 flex-row">
                                <TouchableOpacity onPress={() => router.push('/CreateProfile')}>
                                    <Text className="text-gray-500 font-medium">Privacy Policy</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>

                <AuthCustomFooter />
            </View>
        </SafeAreaView>
    );
}


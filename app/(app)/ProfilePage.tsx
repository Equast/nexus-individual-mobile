import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    KeyboardAvoidingView,
    ScrollView,
    Platform,
    Alert
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import CustomBackground from "@/app/custom_components/CustomBackground";
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logout } from '@/firebase/auth'; // ✅ assumes you have this function

export default function ProfilePage() {
    const router = useRouter();

    const handleLogout = async () => {
        try {
            await logout(); // ✅ Firebase logout + clear + set isLoggedIn false
            await AsyncStorage.clear();
            await AsyncStorage.setItem('isLoggedIn', 'false');
            console.log('🚪 Logged out successfully');
            router.replace('/(auth)/AadhaarVerify');
        } catch (err) {
            console.error('❌ Logout error:', err);
            Alert.alert('Logout Failed', 'Unable to log out. Please try again.');
        }
    };

    return (
        <View className="flex-1 bg-[#04090e]">
            <AuthCustomHeader
                title="Profile Management"
                subtitle="Manage your profile at ease"
            />

            <View className="flex-1 bg-gray-300 relative">
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1 }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View className="items-start flex-col px-6 gap-6 pt-6 justify-center pb-6">
                        <View className="flex justify-center items-center px-6 bg-white h-96 w-full rounded-2xl">
                            {/* Placeholder for Record Box 1 */}
                        </View>

                        <View className="flex justify-center items-center px-6 bg-white h-96 w-full rounded-2xl">
                            {/* Placeholder for Record Box 2 */}
                        </View>

                        <TouchableOpacity
                            onPress={handleLogout}
                            className="flex-row justify-start items-center px-6 bg-red-100 h-20 w-full rounded-2xl"
                        >
                            <Image
                                source={require('../../assets/images/profile_logout_icon.png')}
                                style={{ width: 30, height: 30 }}
                                resizeMode="contain"
                            />
                            <Text className="ml-6 text-black text-lg font-semibold">Log out</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </View>
        </View>
    );
}

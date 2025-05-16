// /app/(app)/index.tsx
import React, { useEffect } from 'react';
import { View, Text, SafeAreaView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import CustomBackground from "@/app/custom_components/CustomBackground";
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Index() {
    const router = useRouter();

    useEffect(() => {
        const timeout = setTimeout(async () => {
            const isLoggedIn = await AsyncStorage.getItem('isLoggedIn');

            if (isLoggedIn === 'true') {
                console.log('🔁 Redirecting to LandingPage');
                router.replace('/(app)/LandingPage');
            } else {
                console.log('🔁 Not logged in — do nothing or go to login');
                // optional: router.replace('/(auth)/LogIn');
            }
        }, 1500);

        return () => clearTimeout(timeout);
    }, []);

    return (
        <SafeAreaView className="flex-1 bg-[#04090e] justify-center items-center">
            <CustomBackground>
                <Text className="text-white text-3xl font-bold mb-4">Nexus</Text>
                <ActivityIndicator size="large" color="#ffffff" />
            </CustomBackground>
        </SafeAreaView>
    );
}


// /app/(auth)/_layout.tsx
// /app/(auth)/_layout.tsx
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import {StatusBar} from "expo-status-bar";
import {View} from "react-native";

export default function AuthLayout() {
    const router = useRouter();

    useEffect(() => {
        const checkIfLoggedIn = async () => {
            const isLoggedIn = await AsyncStorage.getItem('isLoggedIn');
            if (isLoggedIn === 'true') {
                console.log('🔐 Already logged in — redirecting to LandingPage');
                router.replace('/(app)/LandingPage');
            }
        };

        checkIfLoggedIn();
    }, []);

    return (
        <View style={{ flex: 1, backgroundColor: '#04090e' }}>
            <StatusBar style="light" backgroundColor="#04090e" translucent={false} />
            <Stack
                screenOptions={{
                    headerShown: false,
                    animation: 'slide_from_right',
                    gestureEnabled: true,
                }}
            />
        </View>
    );
}


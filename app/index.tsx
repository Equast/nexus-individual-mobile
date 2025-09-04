// app/index.tsx
import { useRouter, useRootNavigationState } from 'expo-router';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '@/firebase/config';


export default function Index() {
    const router = useRouter();
    const rootNavigationState = useRootNavigationState();
    const [hasCheckedAuth, setHasCheckedAuth] = useState(false);

    useEffect(() => {
        if (!rootNavigationState?.key) return; // Wait for layout to be ready

        const checkSession = async () => {
            const flag = await AsyncStorage.getItem('isLoggedIn');

            const unsubscribe = onAuthStateChanged(auth, (user) => {
                if (user && flag === 'true') {
                    console.log('✅ Auto-login: user is already authenticated');
                    router.replace('/(app)/LandingPage');
                } else {
                    console.log('🔐 No user or session expired: redirecting to login');
                    router.replace('/(auth)');
                }
                setHasCheckedAuth(true);
            });

            return unsubscribe;
        };

        checkSession();
    }, [rootNavigationState]);

    return null; // No UI on this page — purely redirects
}

// import { useRouter, useRootNavigationState } from 'expo-router';
// import { useEffect } from 'react';
//
// export default function Index() {
//     const router = useRouter();
//     const rootNavigationState = useRootNavigationState();
//
//     useEffect(() => {
//         if (!rootNavigationState?.key) return; // Wait until root layout is ready
//
//         const isAuthenticated = false; // Replace with your auth check
//
//         if (isAuthenticated) {
//             router.replace('/(app)/LandingPage');
//         } else {
//             router.replace('/(auth)');
//         }
//     }, [rootNavigationState]);
//
//     return null;
// }

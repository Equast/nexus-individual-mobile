// firebase/auth.ts
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    sendEmailVerification
} from 'firebase/auth';

import { auth } from './config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const registerWithEmail = async (email: string, password: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(userCredential.user); // ✅ Send verification email
    await AsyncStorage.setItem('isLoggedIn', 'true'); // ✅ Flag for auto-login
    return userCredential.user;
};

export const loginWithEmail = async (email: string, password: string) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    await AsyncStorage.setItem('isLoggedIn', 'true'); // ✅ Persist login session
    return userCredential.user;
};

// export const logout = async () => {
//     await signOut(auth);
//     await AsyncStorage.removeItem('isLoggedIn'); // ✅ Clear login session
// };
export const logout = async () => {
    try {
        await signOut(auth); // Firebase session logout
        console.log('✅ Firebase logout successful');

        await AsyncStorage.clear(); // Clear everything
        await AsyncStorage.setItem('isLoggedIn', 'false'); // Optional tracking flag

        console.log('✅ AsyncStorage cleared and session reset');
    } catch (error) {
        console.error('❌ Logout failed:', error);
    }
};
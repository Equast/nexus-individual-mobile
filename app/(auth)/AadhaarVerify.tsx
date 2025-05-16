import {
    View, Text, TextInput, TouchableOpacity, Image, SafeAreaView,
    KeyboardAvoidingView, ScrollView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { useState, useEffect,useCallback } from 'react';
import { useRouter } from 'expo-router';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';
import * as ReactNavigation from '@react-navigation/native';
import api from '../../utils/api';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AuthCustomFooter from '../custom_components/AuthCustomFooter';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logout } from '@/firebase/auth';

export default function AadhaarVerify() {
    const [aadhaar, setAadhaar] = useState('');
    const [loading, setLoading] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const [lockTimer, setLockTimer] = useState<number | null>(null);
    const [aadhaarExists, setAadhaarExists] = useState(false);
    const router = useRouter();
    const useFocusEffect = require('@react-navigation/native').useFocusEffect;

    useFocusEffect(
        useCallback(() => {
            const checkLock = async () => {
                const lockStart = await AsyncStorage.getItem('otp_lock_start_time');
                if (!lockStart) return;

                const now = Date.now();
                const elapsed = Math.floor((now - parseInt(lockStart)) / 1000);
                if (elapsed < 300) {
                    const remaining = 300 - elapsed;
                    setIsLocked(true);
                    setLockTimer(remaining);
                } else {
                    setIsLocked(false);
                    setLockTimer(null);
                }
            };

            checkLock();
        }, [])
    );


    useEffect(() => {
        if (lockTimer === null || lockTimer <= 0) return;

        const interval = setInterval(() => {
            setLockTimer(prev => {
                if (!prev || prev <= 1) {
                    setIsLocked(false);
                    return null;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [lockTimer]);

    function formatAadhaarInput(text: string): string {
        const digits = text.replace(/\D/g, '').slice(0, 12);
        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1  ');
        return formatted.trim();
    }

    const handleSubmit = async () => {
        if (aadhaar.length !== 12) {
            Alert.alert('Invalid Aadhaar', 'Aadhaar number must be 12 digits');
            return;
        }

        setLoading(true);
        try {
            // 🔐 Hash Aadhaar
            const saltRounds = 10;
            const hashedAadhaar = bytesToHex(sha256(new TextEncoder().encode(aadhaar)));

            await AsyncStorage.clear();
            console.log('✅ AsyncStorage cleared');
            await AsyncStorage.setItem('hashedAadhaar', hashedAadhaar);




            // 🔍 Check if Aadhaar already exists
            const checkRes = await api.post('/aadhaar/check', { aadhaar });
            if (checkRes.data.exists) {
                setAadhaarExists(true);
                setLoading(false);
                return;
            }

            // ✅ Continue OTP flow
            const response = await api.post('/otp/send', {  aadhaar,hashedAadhaar   });
            const { transactionId } = response.data;

            router.push({
                pathname: '/OTPverify',
                params: {
                    aadhaar,
                    transactionId
                }
            });

        } catch (error: any) {
            const msg = error.response?.data?.message || error.message || 'Something went wrong';
            Alert.alert('Failed to send OTP', msg);
        } finally {
            setLoading(false);
        }
    };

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
                            title="Aadhaar Verification"
                            subtitle="Aadhaar verification secures your account"
                        />

                        <View className="flex-1 bg-white items-center justify-center px-6 pt-6 pb-12">
                            <View className="w-36 h-36 bg-white rounded-2xl shadow-md items-center justify-center mb-6">
                                <Image
                                    source={require('../../assets/images/aadhaar_icon.webp')}
                                    className="w-24 h-24"
                                    resizeMode="contain"
                                />
                            </View>

                            <View className="w-full mt-4 relative">
                                <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                    Aadhaar Number
                                </Text>
                                <TextInput
                                    className="min-w-20 h-[70px] text-2xl text-gray-800 bg-white pt-4 pb-2 px-4 rounded-2xl border-4 border-gray-300 tracking-[0.25em]"
                                    style={{ fontFamily: 'monospace' }}
                                    keyboardType="number-pad"
                                    maxLength={18}
                                    value={formatAadhaarInput(aadhaar)}
                                    onChangeText={(text) => {
                                        setAadhaarExists(false); // reset error if user edits input
                                        setAadhaar(text.replace(/\D/g, '').slice(0, 12));
                                    }}
                                />
                            </View>

                            <TouchableOpacity
                                onPress={handleSubmit}
                                disabled={loading || isLocked}
                                className={`mt-6 w-full py-4 rounded-2xl items-center ${
                                    loading || isLocked ? 'bg-gray-400' : 'bg-blue-600'
                                }`}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text className="text-white font-semibold text-lg">Confirm</Text>
                                )}
                            </TouchableOpacity>

                            {/* ❌ Aadhaar Exists Message */}
                            {aadhaarExists && (
                                <Text className="text-red-500 text-sm mt-2 text-center">
                                    Account already exists. Try logging in.
                                </Text>
                            )}

                            {/* 🔒 Timer Lock Message */}
                            {isLocked && lockTimer !== null && (
                                <Text className="text-red-500 text-sm mt-2 text-center">
                                    [{String(Math.floor(lockTimer / 60)).padStart(2, '0')}:
                                    {String(lockTimer % 60).padStart(2, '0')}] Please wait until the restriction ends before requesting another OTP.
                                </Text>
                            )}

                            <View className="mt-4 flex-row">
                                <Text className="text-gray-500">Already have an account? </Text>
                                <TouchableOpacity onPress={() => router.push('/LogIn')}>
                                    <Text className="text-blue-600 font-medium">Log in</Text>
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

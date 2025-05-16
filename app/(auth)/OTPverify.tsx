import {
    View, Text, TextInput, TouchableOpacity, Image, SafeAreaView,
    KeyboardAvoidingView, ScrollView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../utils/api';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AuthCustomFooter from '../custom_components/AuthCustomFooter';

const LOCK_START_KEY = 'otp_lock_start_time';

export default function OTPverify() {
    const { aadhaar, transactionId } = useLocalSearchParams();
    const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
    const [timeLeft, setTimeLeft] = useState<number>(60);
    const [verifying, setVerifying] = useState<boolean>(false);
    const [maxAttemptsReached, setMaxAttemptsReached] = useState<boolean>(false);
    const [lockTimer, setLockTimer] = useState<number | null>(null);
    const [showTempToast, setShowTempToast] = useState<boolean>(false);
    const [lockMessage, setLockMessage] = useState<string>('');
    const inputs = useRef<Array<TextInput | null>>([]);
    const router = useRouter();

    const logAsyncStorageContents = async () => {
        try {
            const keys = await AsyncStorage.getAllKeys();
            const entries = await AsyncStorage.multiGet(keys);
            console.log('📦 AsyncStorage Contents:');
            entries.forEach(([key, value]) => {
                console.log(`🔑 ${key}: ${value}`);
            });
        } catch (error) {
            console.error('❌ Error logging AsyncStorage:', error);
        }
    };


    useEffect(() => {
        const checkPreviousLock = async () => {
            const lockStart = await AsyncStorage.getItem(LOCK_START_KEY);
            if (!lockStart) return;

            const now = Date.now();
            const elapsed = Math.floor((now - parseInt(lockStart)) / 1000);
            if (elapsed < 300) {
                setMaxAttemptsReached(true);
                setLockTimer(300 - elapsed);
                setTimeLeft(0);
                setShowTempToast(true);
                setLockMessage('Maximum Attempts Reached. Try again after 5 minutes.');
                setTimeout(() => setShowTempToast(false), 5000);
            } else {
                await AsyncStorage.removeItem(LOCK_START_KEY);
            }
        };

        checkPreviousLock();
        setOtp(['', '', '', '', '', '']);
        inputs.current[0]?.focus();

        logAsyncStorageContents();
    }, []);

    useEffect(() => {
        if (timeLeft <= 0 || maxAttemptsReached) return;
        const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
        return () => clearInterval(timer);
    }, [timeLeft, maxAttemptsReached]);

    useEffect(() => {
        if (lockTimer === null || lockTimer <= 0) return;

        const interval = setInterval(() => {
            setLockTimer(prev => {
                if (!prev || prev <= 1) {
                    (async () => {
                        await AsyncStorage.removeItem(LOCK_START_KEY);
                        setMaxAttemptsReached(false);
                        setLockTimer(null);
                        setLockMessage('Click on Resend to verify again.');
                    })();
                    return null;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [lockTimer]);

    const handleChange = (value: string, index: number) => {
        if (value !== '' && !/^\d$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        if (value && index < 5) {
            inputs.current[index + 1]?.focus();
        }
    };

    const handleVerify = async () => {
        const code = otp.join('');
        if (code.length < 6) {
            Alert.alert('Invalid OTP', 'Please enter all 6 digits.');
            return;
        }

        setVerifying(true);
        try {
            await api.post('/otp/verify', {
                aadhaar,
                otp: code,
                transactionId,
            });

            Alert.alert('✅ Success', 'OTP Verified Successfully');
            await AsyncStorage.removeItem(LOCK_START_KEY);
            router.push('/SignUp');

        } catch (err:any) {
            const status = err.response?.status;
            const message = err.response?.data?.message || 'OTP verification failed';

            console.log('OTP verify error:', status, message);

            if (
                status === 429 ||
                message.toLowerCase().includes('max attempts') ||
                message.toLowerCase().includes('too many attempts')
            ) {
                const now = Date.now();
                await AsyncStorage.setItem(LOCK_START_KEY, now.toString());

                setMaxAttemptsReached(true);
                setLockTimer(300);
                setTimeLeft(0);
                setLockMessage('Maximum Attempts Reached. Try again after 5 minutes.');
                setShowTempToast(true);
                setTimeout(() => setShowTempToast(false), 5000);

            } else {
                Alert.alert('Verification Failed', message);
            }
        } finally {
            setVerifying(false);
        }
    };

    const handleResend = async () => {
        if (maxAttemptsReached) return;

        try {
            setTimeLeft(60);
            setLockMessage('');
            setOtp(['', '', '', '', '', '']);
            inputs.current[0]?.focus();

            const response = await api.post('/otp/resend', {
                aadhaar,
                transactionId
            });

            console.log('Resend OTP success:', response.data);
            Alert.alert('OTP Sent', 'A new OTP has been sent to your registered phone number.');
        } catch (error: any) {
            const message = error.response?.data?.message || 'Something went wrong';
            console.error('Resend OTP error:', message);
            Alert.alert('Resend Failed', message);
        }
    };



    return (
        <SafeAreaView className="flex-1 bg-[#04090e]">
            <View className="flex-1 relative">
                <KeyboardAvoidingView
                    className="flex-1"
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
                >
                    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
                        <AuthCustomHeader title="OTP Verification" subtitle="Check Aadhaar registered phone number" />

                        <View className="flex-1 bg-white items-center px-6 pt-6 justify-center pb-12">
                            <View className="w-36 h-36 bg-white rounded-2xl shadow-md items-center justify-center mb-6">
                                <Image
                                    source={require('../../assets/images/aadhaar_icon.webp')}
                                    className="w-24 h-24"
                                    resizeMode="contain"
                                />
                            </View>

                            {/* Timer / Lock Info */}
                            <View className="w-full flex-row justify-start mb-1">
                                {maxAttemptsReached ? (
                                    <Text className="text-red-500 text-sm">You can try again in {lockTimer}s</Text>
                                ) : (
                                    <Text className="text-sm text-gray-500">Time left: {timeLeft}s</Text>
                                )}
                            </View>

                            {/* OTP Inputs */}
                            <View className="flex-row justify-between w-full px-2 mb-4">
                                {otp.map((digit, index) => (
                                    <TextInput
                                        key={index}
                                        ref={(ref) => (inputs.current[index] = ref)}
                                        className="w-[50px] h-[60px] text-2xl text-center text-gray-800 bg-white rounded-[10px] border-2 border-gray-300"
                                        keyboardType="number-pad"
                                        maxLength={1}
                                        value={digit}
                                        onChangeText={(value: string) => handleChange(value, index)}
                                        onKeyPress={({ nativeEvent }) => {
                                            if (nativeEvent.key === 'Backspace' && otp[index] === '' && index > 0) {
                                                inputs.current[index - 1]?.focus();
                                            }
                                        }}
                                        editable={!maxAttemptsReached}
                                    />
                                ))}
                            </View>

                            {/* Verify Button */}
                            <TouchableOpacity
                                className={`mt-6 w-full py-4 rounded-2xl items-center ${maxAttemptsReached ? 'bg-gray-400' : 'bg-blue-600'}`}
                                onPress={handleVerify}
                                disabled={verifying || maxAttemptsReached}
                            >
                                {verifying ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text className="text-white font-semibold text-lg">Verify</Text>
                                )}
                            </TouchableOpacity>

                            {/* Resend Button */}
                            <View className="mt-4 flex-row">
                                <Text className="text-gray-500 font-medium">Didn't receive OTP? </Text>
                                <TouchableOpacity
                                    onPress={handleResend}
                                    disabled={timeLeft > 0 || maxAttemptsReached}
                                >
                                    <Text className={`font-medium ${
                                        timeLeft > 0 || maxAttemptsReached ? 'text-gray-400' : 'text-blue-600'
                                    }`}>
                                        Resend
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* Lock Message */}
                            {showTempToast && (
                                <Text className="text-red-500 text-sm mt-3 text-center">
                                    {lockMessage}
                                </Text>
                            )}

                            {!showTempToast && lockMessage && (
                                <Text className="text-yellow-600 text-sm mt-3 text-center">
                                    {lockMessage}
                                </Text>
                            )}
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>

                <AuthCustomFooter />
            </View>
        </SafeAreaView>
    );
}

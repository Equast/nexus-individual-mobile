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
    Modal,
    Pressable,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { AntDesign } from '@expo/vector-icons';
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AuthCustomFooter from '../custom_components/AuthCustomFooter';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '@/firebase/config'; // adjust path if needed

export default function AadhaarVerify() {
    const [aadhaar, setAadhaar] = useState('');
    const [username, setUsername] = useState('');
    const [gender, setGender] = useState('');
    const [genderModalVisible, setGenderModalVisible] = useState(false);
    const router = useRouter();

    const genderOptions = ['Male', 'Female', 'Others'];

    useEffect(() => {
        const logStorage = async () => {
            const keys = await AsyncStorage.getAllKeys();
            const entries = await AsyncStorage.multiGet(keys);
            console.log('📦 AsyncStorage Contents on CreateProfile:');
            entries.forEach(([key, value]) => {
                console.log(`🔑 ${key}: ${value}`);
            });
        };
        logStorage();
    }, []);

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
                            title="Create Your Profile"
                            subtitle="Customize for better experience"
                        />

                        <View className="flex-1 bg-white items-center justify-center px-6 pt-6 pb-12">
                            {/* Profile Icon */}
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

                            {/* Username Input */}
                            <View className="w-full mt-6 relative">
                                <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                    Username
                                </Text>
                                <TextInput
                                    className="w-full h-[60px] text-xl text-gray-800 bg-white pt-4 pb-2 px-4 rounded-2xl border-4 border-gray-300 tracking-[0.1em]"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={username}
                                    onChangeText={setUsername}
                                />
                            </View>

                            {/* Gender Modal Trigger */}
                            <View className="w-full mt-6 relative z-10">
                                <Text className="absolute left-6 -top-2 bg-white px-1 text-sm text-gray-500 z-10">
                                    Gender
                                </Text>
                                <TouchableOpacity
                                    onPress={() => setGenderModalVisible(true)}
                                    className="flex-row justify-between items-center w-full h-[55px] px-4 border-4 border-gray-300 rounded-2xl bg-white"
                                    activeOpacity={0.8}
                                >
                                    <Text className={`text-xl ${gender ? 'text-gray-800' : 'text-gray-400'}`}>
                                        {gender || 'Select Gender'}
                                    </Text>
                                    <AntDesign name="down" size={20} color="#6B7280" />
                                </TouchableOpacity>
                            </View>

                            {/* Next Button */}
                            <TouchableOpacity
                                className="mt-6 w-full bg-blue-600 py-4 rounded-2xl items-center"
                                onPress={async () => {
                                    try {
                                        console.log('Aadhaar:', aadhaar);

                                        const user = auth.currentUser;
                                        const firebaseUID = user?.uid;

                                        if (!firebaseUID) {
                                            throw new Error('No authenticated user found');
                                        }

                                        await AsyncStorage.multiSet([
                                            ['username', username],
                                            ['gender', gender],
                                            ['firebaseUID', firebaseUID]
                                        ]);

                                        router.push('/UploadImage');
                                    } catch (err) {
                                        console.error('❌ Failed to save to AsyncStorage:', err);
                                    }
                                }}

                            >
                                <Text className="text-white font-semibold text-lg">Next</Text>
                            </TouchableOpacity>

                            {/* Privacy Policy */}
                            <View className="mt-4 flex-row">
                                <TouchableOpacity onPress={() => router.push('/LogIn')}>
                                    <Text className="text-gray-500 font-medium">Privacy Policy</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>

                {/* Footer */}
                <AuthCustomFooter />

                {/* Gender Modal */}
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={genderModalVisible}
                    onRequestClose={() => setGenderModalVisible(false)}
                >
                    <Pressable
                        onPress={() => setGenderModalVisible(false)}
                        className="flex-1 bg-black/40 justify-center items-center px-4"
                    >
                        <View className="w-full max-w-md bg-white rounded-2xl p-6">
                            <Text className="text-lg font-semibold text-gray-800 mb-4">Select Gender</Text>
                            {genderOptions.map((option) => (
                                <TouchableOpacity
                                    key={option}
                                    onPress={() => {
                                        setGender(option);
                                        setGenderModalVisible(false);
                                    }}
                                    className="py-3 px-4 rounded-xl hover:bg-gray-100"
                                >
                                    <Text className="text-base text-gray-800">{option}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Pressable>
                </Modal>
            </View>
        </SafeAreaView>
    );
}
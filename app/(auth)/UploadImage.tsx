import {
    View,
    Text,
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
import AuthCustomHeader from '../custom_components/AuthCustomHeader';
import AuthCustomFooter from '../custom_components/AuthCustomFooter';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../utils/api';

export default function UploadImage() {
    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        try {
            setSubmitting(true);

            // Get all keys and values
            const keys = await AsyncStorage.getAllKeys();
            const entries = await AsyncStorage.multiGet(keys);
            const userData = Object.fromEntries(entries);

            console.log('🧾 Final userData payload to MongoDB:', userData);

            // Push user data to backend
            const response = await api.post('/users', userData);
            console.log('📤 MongoDB Response:', response.data);

            // ✅ Retain firebaseId before clearing
            const firebaseId = userData.firebaseId;


            if (firebaseId) {
                await AsyncStorage.clear();

                await AsyncStorage.setItem('firebaseId', firebaseId);
                await AsyncStorage.setItem('isLoggedIn', 'true');

                console.log('✅ AsyncStorage cleared. Retained: firebaseId & isLoggedIn');
            } else {
                console.warn('⚠️ firebaseId missing, skipping storage retain');
            }

            console.log('✅ AsyncStorage cleared. Retained: firebaseId & isLoggedIn');

            // ✅ Navigate to LandingPage
            router.push('/(app)');
        } catch (error) {
            console.error('❌ Failed to push to MongoDB:', error);
            Alert.alert('Error', 'Failed to submit data. Please try again.');
        } finally {
            setSubmitting(false);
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
                            title="Upload Your Picture"
                            subtitle="Identity for better security"
                        />

                        <View className="flex-1 bg-white items-center px-6 pt-6 pb-12 justify-center">
                            {/* Simulated Profile Icon */}
                            <View className="w-44 h-44 bg-white rounded-2xl shadow-md items-center justify-center mb-6 relative">
                                <Image
                                    source={require('../../assets/images/navbar_profile_icon.png')}
                                    className="w-24 h-24"
                                    resizeMode="contain"
                                />
                            </View>

                            <TouchableOpacity
                                className="mt-6 w-1/2 border-dashed border-2 py-3 rounded-2xl items-center justify-center gap-3 flex-row px-2"
                                disabled
                            >
                                <Image
                                    source={require('../../assets/images/profile_edit_icon.png')}
                                    className="w-10 h-10"
                                    resizeMode="contain"
                                />
                                <Text className="text-black font-semibold text-lg">Edit (disabled)</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                className={`mt-6 w-full py-4 rounded-2xl items-center ${submitting ? 'bg-gray-400' : 'bg-blue-600'}`}
                                onPress={handleSubmit}
                                disabled={submitting}
                            >
                                <Text className="text-white font-semibold text-lg">
                                    {submitting ? 'Submitting...' : 'Start'}
                                </Text>
                            </TouchableOpacity>

                            <View className="mt-4 flex-row">
                                <Text className="text-gray-400 font-medium">Privacy Policy</Text>
                            </View>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>

                <AuthCustomFooter />
            </View>
        </SafeAreaView>
    );
}



// import {
//     View,
//     Text,
//     TextInput,
//     TouchableOpacity,
//     Image,
//     SafeAreaView,
//     KeyboardAvoidingView,
//     ScrollView,
//     Platform
// } from 'react-native';
// import { useEffect, useState } from 'react';
// import { useRouter } from 'expo-router';
// import AuthCustomHeader from '../custom_components/AuthCustomHeader';
// import AuthCustomFooter from '../custom_components/AuthCustomFooter';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import api from '../../utils/api';
// import axios from 'axios';
//
// export default function UploadImage() {
//     const router = useRouter();
//     const [submitting, setSubmitting] = useState(false);
//
//     const handleSubmit = async () => {
//         try {
//             setSubmitting(true);
//
//             const keys = await AsyncStorage.getAllKeys();
//             const entries = await AsyncStorage.multiGet(keys);
//             const userData = Object.fromEntries(entries);
//
//             console.log('🧾 Final userData payload to MongoDB:', userData);
//
//             const response = await api.post('/users', userData);
//             console.log('📤 MongoDB Response:', response.data);
//
//             // ✅ Preserve isLoggedIn after clearing all other keys
//             await AsyncStorage.clear();
//             await AsyncStorage.setItem('isLoggedIn', 'true');
//             console.log('✅ AsyncStorage cleared. isLoggedIn = true');
//
//             // ✅ Navigate to LandingPage
//             router.push('/(app)');
//         } catch (error) {
//             console.error('❌ Failed to push to MongoDB:', error);
//         } finally {
//             setSubmitting(false);
//         }
//     };
//
//
//     return (
//         <SafeAreaView className="flex-1 bg-[#04090e]">
//             <View className="flex-1">
//                 <KeyboardAvoidingView
//                     className="flex-1"
//                     behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//                     keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
//                 >
//                     <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
//                         <AuthCustomHeader
//                             title="Upload Your Picture"
//                             subtitle="Identity for better security"
//                         />
//
//                         <View className="flex-1 bg-white items-center px-6 pt-6 pb-12 justify-center">
//                             {/* Simulated Profile Icon */}
//                             <View className="w-44 h-44 bg-white rounded-2xl shadow-md items-center justify-center mb-6 relative">
//                                 <Image
//                                     source={require('../../assets/images/navbar_profile_icon.png')} // ✅ Simulated image
//                                     className="w-24 h-24"
//                                     resizeMode="contain"
//                                 />
//                             </View>
//
//                             <TouchableOpacity
//                                 className="mt-6 w-1/2 border-dashed border-2 py-3 rounded-2xl items-center justify-center gap-3 flex-row px-2"
//                                 disabled
//                             >
//                                 <Image
//                                     source={require('../../assets/images/profile_edit_icon.png')}
//                                     className="w-10 h-10"
//                                     resizeMode="contain"
//                                 />
//                                 <Text className="text-black font-semibold text-lg">Edit (disabled)</Text>
//                             </TouchableOpacity>
//
//                             {/* Start Button to trigger Mongo push */}
//                             <TouchableOpacity
//                                 className={`mt-6 w-full py-4 rounded-2xl items-center ${submitting ? 'bg-gray-400' : 'bg-blue-600'}`}
//                                 onPress={handleSubmit}
//                                 disabled={submitting}
//                             >
//                                 <Text className="text-white font-semibold text-lg">
//                                     {submitting ? 'Submitting...' : 'Start'}
//                                 </Text>
//                             </TouchableOpacity>
//
//                             <View className="mt-4 flex-row">
//                                 <Text className="text-gray-400 font-medium">Privacy Policy</Text>
//                             </View>
//                         </View>
//                     </ScrollView>
//                 </KeyboardAvoidingView>
//
//                 <AuthCustomFooter />
//             </View>
//         </SafeAreaView>
//     );
// }
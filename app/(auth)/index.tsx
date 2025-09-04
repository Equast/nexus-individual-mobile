// app/(auth)/index.tsx
import { Text, TouchableOpacity, View, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import CustomBackground from '../custom_components/CustomBackground';
import { MotiView } from 'moti';
import Animated, { Easing } from 'react-native-reanimated';

export default function Index() {
    const router = useRouter();

    return (
        <SafeAreaView className="flex-1">
            <CustomBackground>
                <StatusBar style="light" backgroundColor="transparent" translucent />

                <View className="flex-1 justify-center items-center px-4">
                    {/* Zoom-out Welcome Animation */}
                    <MotiView
                        from={{ opacity: 0, scale: 1.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                            type: 'timing',
                            duration: 1000,
                            easing: Easing.out(Easing.exp),
                        }}
                    >
                        <Text className="text-6xl text-white font-extrabold mb-8 mt-12">
                            Welcome
                        </Text>
                    </MotiView>

                    {/* Zoom-out Button Animation */}
                    <MotiView
                        from={{ opacity: 0, scale: 1.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{
                            type: 'timing',
                            duration: 1000,
                            delay: 300,
                            easing: Easing.out(Easing.exp),
                        }}
                    >
                        <TouchableOpacity
                            className="bg-white px-6 py-3 rounded-xl"
                            onPress={() => router.push('/AadhaarVerify')}
                        >
                            <Text className="text-black text-base font-semibold">
                                Verify your identity
                            </Text>
                        </TouchableOpacity>
                    </MotiView>
                </View>
            </CustomBackground>
        </SafeAreaView>
    );
}
